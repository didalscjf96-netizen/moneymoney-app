// 24시간 실시간 시세 저장소.
//  - 대표 종목·지수: /api/stock + /api/ref 로 시작하고, Hyperliquid 공개 API를 2초마다 직접 조회해요(웹사이트와 같은 방식).
//  - 종목별 해외 선물: /perps.json 매핑에 따라 Binance·Bybit·Hyperliquid 공개 시세를 받아요.
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { getStockFeed, getRef, hlXyz, loadPerps, loadSymbols, getJSON, type Feat, type PerpEntry } from './api';

type L = () => void;
const listeners = new Set<L>();
let ver = 0;
const emit = () => { ver++; listeners.forEach(f => f()); };
const sub = (f: L) => { listeners.add(f); return () => { listeners.delete(f); }; };
const snap = () => ver;
export function useLive() { return useSyncExternalStore(sub, snap, snap); }

// ---------- 대표 종목 ----------
export const FEAT: Record<string, Feat & { px: number }> = {};
export let FX: number | null = null;
export let REF: Record<string, { ref: number; refAt: number; spark?: number[] }> = {};
export let BASIS: Record<string, string> = {};
export let featAt = 0;
export let featErr = false;
let featStarted = false;

export function featChg(sym: string): number | null {
  const x = FEAT[sym]; if (!x) return null;
  const r = REF[sym]; const base = r && r.ref ? r.ref : x.prev;
  return base ? x.px / base - 1 : null;
}
export function featRef(sym: string) { const x = FEAT[sym]; const r = REF[sym]; return r && r.ref ? r.ref : x ? x.prev : null; }

async function featBoot() {
  if (featStarted) return; featStarted = true;
  try {
    const [st, rf] = await Promise.allSettled([getStockFeed(), getRef()]);
    if (st.status === 'fulfilled') {
      if (st.value.fx) FX = st.value.fx.rate;
      st.value.items.forEach(x => { FEAT[x.sym] = { ...x, px: x.usd }; });
      featAt = st.value.fetchedAt; featErr = false;
    } else featErr = true;
    if (rf.status === 'fulfilled') { REF = rf.value.items || {}; BASIS = rf.value.basis || {}; }
  } catch { featErr = true; }
  emit();
  const tick = async () => {
    if (active) {
      try {
        const m = await hlXyz();
        Object.keys(FEAT).forEach(s => { const y = m[s]; if (y) { FEAT[s].px = y.px; if (y.prev) FEAT[s].prev = y.prev; } });
        featAt = Date.now(); featErr = false;
      } catch {
        try { const d = await getStockFeed(); if (d.fx) FX = d.fx.rate; d.items.forEach(x => { if (FEAT[x.sym]) FEAT[x.sym].px = x.usd; else FEAT[x.sym] = { ...x, px: x.usd }; }); featAt = Date.now(); featErr = false; } catch { featErr = true; }
      }
      emit();
    }
    setTimeout(tick, 2000);
  };
  setTimeout(tick, 2000);
  setInterval(async () => { try { const r = await getRef(); REF = r.items || {}; BASIS = r.basis || {}; emit(); } catch {} }, 600000);
}

// ---------- 종목별 선물 ----------
export type PerpPx = { p: number; at: number };
const PPX: Record<string, PerpPx> = {};
export let PERP_MAP: Record<string, PerpEntry> = {};
export type MvRow = { code: string; name: string; p: number; c: number; q: number; v: string; kr: boolean };
export let MOVERS: MvRow[] = [];
export let moversAt = 0;
export let moversVenues: string[] = [];
let NAMES: Record<string, string> = {};
const isKR = (c: string) => /^[0-9][0-9A-Z]{5}$/.test(c);
export const VEN: Record<string, string> = { bn: 'Binance', hl: 'Hyperliquid', by: 'Bybit' };

async function pullPerps() {
  if (!Object.keys(PERP_MAP).length) return;
  const D: Record<string, { p: number; c: number | null; q: number }> = {};
  const ok: string[] = [];
  const jobs: Promise<any>[] = [];
  const vals = Object.values(PERP_MAP);
  if (vals.some(e => e[0] === 'bn')) jobs.push(getJSON('https://fapi.binance.com/fapi/v1/ticker/24hr').then((L: any) => {
    if (!Array.isArray(L)) return; L.forEach((t: any) => { D['bn|' + t.symbol] = { p: +t.lastPrice, c: +t.priceChangePercent / 100, q: +t.quoteVolume }; }); ok.push('bn');
  }).catch(() => {}));
  if (vals.some(e => e[0] === 'by')) jobs.push(getJSON('https://api.bybit.com/v5/market/tickers?category=linear').then((j: any) => {
    ((j.result && j.result.list) || []).forEach((t: any) => { const b = +t.bid1Price, a = +t.ask1Price; D['by|' + t.symbol] = { p: b > 0 && a > 0 ? (a + b) / 2 : +t.lastPrice, c: +t.price24hPcnt, q: +t.turnover24h }; }); ok.push('by');
  }).catch(() => {}));
  const dexes = [...new Set(vals.filter(e => e[0] === 'hl').map(e => e[2] || 'xyz'))];
  dexes.forEach(d => jobs.push((async () => {
    const r = await fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'metaAndAssetCtxs', dex: d }) });
    const [m, cx] = await r.json();
    m.universe.forEach((u: any, i: number) => { const x = cx[i]; if (!x) return; const p = +x.markPx, pv = +x.prevDayPx; D['hl|' + u.name] = { p, c: pv ? p / pv - 1 : null, q: +x.dayNtlVlm }; });
    ok.push('hl');
  })().catch(() => {})));
  await Promise.all(jobs);
  const now = Date.now(); const R: MvRow[] = [];
  Object.entries(PERP_MAP).forEach(([code, e]) => {
    const x = D[e[0] + '|' + e[1]]; if (!x || !isFinite(x.p) || x.p <= 0) return;
    PPX[e[0] + '|' + e[1]] = { p: x.p, at: now };
    if (x.c == null || !isFinite(x.c) || !(x.q >= 50000)) return;
    R.push({ code, name: NAMES[code] || code, p: x.p, c: x.c, q: x.q, v: e[0], kr: isKR(code) });
  });
  if (R.length) { MOVERS = R; moversAt = now; moversVenues = ['bn', 'by', 'hl'].filter(k => ok.includes(k)).map(k => VEN[k]); }
  emit();
}

export function perpOf(code: string): { usd: number; v: string } | null {
  const e = PERP_MAP[code]; if (!e) return null;
  const o = PPX[e[0] + '|' + e[1]]; if (!o || Date.now() - o.at > 120000) return null;
  return { usd: o.p, v: e[0] };
}
export function hasPerp(code: string) { return !!PERP_MAP[code]; }
export function nameOf(code: string) { return NAMES[code] || code; }

let perpStarted = false;
async function perpBoot() {
  if (perpStarted) return; perpStarted = true;
  try {
    const [m, sy] = await Promise.all([loadPerps(), loadSymbols().catch(() => [])]);
    PERP_MAP = m; sy.forEach(s => { NAMES[s.code] = s.name; });
  } catch {}
  await pullPerps();
  const loop = async () => { if (active) await pullPerps(); setTimeout(loop, 3000); };
  setTimeout(loop, 3000);
}

let active = true;
AppState.addEventListener('change', s => { active = s === 'active'; if (active) { pullPerps(); } });

export function useLiveBoot() {
  useEffect(() => { featBoot(); perpBoot(); }, []);
  useLive();
}
export async function refreshLive() { await Promise.all([pullPerps(), (async () => { try { const d = await getStockFeed(); d.items.forEach(x => { if (FEAT[x.sym]) FEAT[x.sym].px = x.usd; }); } catch {} })()]); emit(); }
