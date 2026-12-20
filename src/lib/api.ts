// 머니머니 웹사이트(https://moneymoney-kr.vercel.app)의 공개 데이터와 해외 거래소 공개 시세를 그대로 써요.
export const SITE = 'https://moneymoney-kr.vercel.app';

export async function getJSON<T = any>(url: string, ms = 12000): Promise<T> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url.startsWith('http') ? url : SITE + url, { signal: c.signal, headers: { Accept: 'application/json' } });
    const j = await r.json().catch(() => null);
    if (!r.ok) { const e: any = new Error((j && j.msg) || 'http ' + r.status); e.status = r.status; e.data = j; throw e; }
    return j as T;
  } finally { clearTimeout(t); }
}
export async function postJSON<T = any>(url: string, body: any, headers: Record<string, string> = {}, ms = 12000): Promise<T> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url.startsWith('http') ? url : SITE + url, {
      method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers }, body: JSON.stringify(body),
    });
    const j: any = await r.json().catch(() => null);
    if (!r.ok || (j && j.ok === false)) { const e: any = new Error((j && j.msg) || '잠시 문제가 생겼어요. 다시 시도해 주세요.'); e.status = r.status; e.data = j; throw e; }
    return j as T;
  } finally { clearTimeout(t); }
}

// ---------- 종목 목록 ----------
export type Sym = { code: string; name: string; en: string; mk: 'kr' | 'us'; market: string; key: string };
let SYMS: Sym[] | null = null; let symsP: Promise<Sym[]> | null = null;
export function loadSymbols(): Promise<Sym[]> {
  if (SYMS) return Promise.resolve(SYMS);
  if (!symsP) symsP = getJSON('/symbols.json').then((d: any) => {
    const L: Sym[] = [];
    (d.kr || []).forEach(([c, nm, mkt]: any[]) => L.push({ code: c, name: nm, en: '', mk: 'kr', market: mkt || '', key: (nm + ' ' + c).toLowerCase() }));
    (d.us || []).forEach(([c, ko, en, mkt]: any[]) => L.push({ code: c, name: ko || en, en: en || '', mk: 'us', market: mkt || '', key: ((ko || '') + ' ' + (en || '') + ' ' + c).toLowerCase() }));
    SYMS = L; return L;
  }).catch(e => { symsP = null; throw e; });
  return symsP;
}
export function searchSymbols(L: Sym[], q: string, cat: 'all' | 'kr' | 'us', limit = 60): Sym[] {
  const s = q.trim().toLowerCase().replace(/\s+/g, ' ');
  const pool = cat === 'all' ? L : L.filter(x => x.mk === cat);
  if (!s) return [];
  const exact: Sym[] = [], pre: Sym[] = [], inc: Sym[] = [];
  for (const x of pool) {
    const nm = x.name.toLowerCase(), en = x.en.toLowerCase(), c = x.code.toLowerCase();
    if (nm === s || c === s || en === s) exact.push(x);
    else if (nm.startsWith(s) || c.startsWith(s) || en.startsWith(s)) pre.push(x);
    else if (x.key.includes(s)) inc.push(x);
    if (exact.length + pre.length > limit * 3) break;
  }
  return [...exact, ...pre, ...inc].slice(0, limit);
}

// ---------- 대표 종목·지수 (Hyperliquid trade.xyz 무기한 선물, 24시간) ----------
export type Feat = { sym: string; ko: string; en: string; g: string; rule: string; code: string; lev: string; usd: number; krw: number | null; prev: number | null; chg: number | null; vol: number };
export type StockFeed = { fetchedAt: number; fx: { rate: number } | null; items: Feat[] };
export const getStockFeed = () => getJSON<StockFeed>('/api/stock');
export type RefFeed = { items: Record<string, { ref: number; refAt: number; spark?: number[] }>; basis: Record<string, string> };
export const getRef = () => getJSON<RefFeed>('/api/ref');

export async function hlXyz(): Promise<Record<string, { px: number; prev: number | null }>> {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000);
  try {
    const r = await fetch('https://api.hyperliquid.xyz/info', { method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'metaAndAssetCtxs', dex: 'xyz' }) });
    if (!r.ok) throw new Error('hl ' + r.status);
    const [m, ctx] = await r.json(); const o: Record<string, { px: number; prev: number | null }> = {};
    m.universe.forEach((a: any, i: number) => { const x = ctx[i]; const px = +(x.midPx || x.markPx); if (!px) return; o[a.name.replace('xyz:', '')] = { px, prev: +x.prevDayPx || null }; });
    return o;
  } finally { clearTimeout(t); }
}

// ---------- 종목별 해외 선물 매핑 ----------
export type PerpEntry = [string, string, string?];
let PERPS: Record<string, PerpEntry> | null = null;
export async function loadPerps(): Promise<Record<string, PerpEntry>> {
  if (PERPS) return PERPS;
  const d = await getJSON('/perps.json'); PERPS = d.m || {}; return PERPS!;
}

// ---------- 거래소 시세 ----------
export type Quote = {
  code: string; name: string; market: string; cur: string; price: number; prev: number | null; diff: number | null; pct: number | null;
  open: number | null; high: number | null; low: number | null; vol: number | null; value: string; at: string; status: string; session: string;
  ext: { open: boolean; type: string; price: number; diff: number; pct: number; at: string } | null; live: boolean; regularClose?: number | null;
  fx: number | null; reuters: string; source: string;
};
export const getQuote = (code: string) => getJSON<Quote>('/api/quote?s=' + encodeURIComponent(code));
export type ChartData = { kind: string; bars: { time: number; open: number; high: number; low: number; close: number; volume: number }[] };
export const getChart = (code: string, range: string, rc?: string) => getJSON<ChartData>('/api/quote?s=' + encodeURIComponent(code) + '&c=' + range + (rc ? '&rc=' + encodeURIComponent(rc) : ''));

// ---------- 코인 ----------
export type Coin = { sym: string; ko: string; warn: boolean; price: number; chg: number; vol24: number; ts: number };
export const getCoins = () => getJSON<{ source: string; items: Coin[] }>('/api/coin');

// ---------- 뉴스 ----------
export type News = { title: string; link: string; at: number; src: string; cat: string; lang: string; ko?: string; slug?: string };
export const getNews = () => getJSON<{ sources: { id: string; name: string }[]; items: News[] }>('/api/news');

// ---------- 예금·적금 ----------
export type Dep = { bank: string; name: string; url: string; base: Record<string, number>; max: Record<string, number>; info?: Record<string, string> };
export type DepFeed = { asOf: string; source: string; deposit: Dep[]; saving: Dep[] };
export const getDeposits = () => getJSON<DepFeed>('/api/deposit');

// ---------- 카드 ----------
export type Card = { id: string; type: string; name: string; issuer: string; fee: number | null; perf: string; rates: Record<string, number>; summary: string; noPerf: boolean; groups: [string[], number][] | null; cap?: number; estSectors?: string[]; discontinued?: boolean };
export type CardData = { asOf: string; checkedAt?: string; sectors: [string, string, number][]; cards: Card[] };
export const getCards = () => getJSON<CardData>('/data.json');
