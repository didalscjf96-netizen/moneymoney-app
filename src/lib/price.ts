// 가격 표시 규칙(웹사이트와 같음):
//  해외 선물이 있는 종목은 24시간 선물가를 대표 가격으로, 국내 종목은 KRX 정규장(평일 09:00~15:30 KST)에 거래소 시세를 대표로 보여 줘요.
//  선물이 없는 종목은 거래소 시세(미국 장외 포함)를 보여 줘요.
import { useEffect, useState } from 'react';
import type { Quote } from './api';
import { perpOf, FX } from './live';
import { isKR } from './format';

export function krRegularNow(d = new Date()) {
  const k = new Date(d.getTime() + 9 * 36e5);
  const wd = k.getUTCDay(); if (wd === 0 || wd === 6) return false;
  const m = k.getUTCHours() * 60 + k.getUTCMinutes();
  return m >= 540 && m < 930;
}

export type Shown = { p: number | null; cur: 'KRW' | 'USD'; chg: number | null; diff: number | null; src: string; sub?: string };

export function shownPrice(code: string, q: Quote | null | undefined, fxIn?: number | null): Shown {
  const kr = isKR(code);
  const fx = (q && q.fx) || fxIn || FX;
  const f = perpOf(code);
  if (q && q.price != null) {
    const krReg = kr && q.session === '정규장';
    if (f && !krReg) {
      if (kr) { if (fx) { const p = Math.round(f.usd * fx); return { p, cur: 'KRW', chg: q.prev ? p / q.prev - 1 : null, diff: q.prev ? p - q.prev : null, src: '해외 선물 · 24시간', sub: '거래소 시세 ' + q.price.toLocaleString('ko-KR') + '원 · ' + (q.session || '') }; } }
      else return { p: f.usd, cur: 'USD', chg: q.prev ? f.usd / q.prev - 1 : null, diff: q.prev ? f.usd - q.prev : null, src: '해외 선물 · 24시간', sub: '거래소 시세 $' + q.price.toFixed(2) + ' · ' + (q.session || '') };
    }
    if (!kr && q.ext && q.ext.price != null) {
      return { p: q.ext.price, cur: 'USD', chg: q.prev ? q.ext.price / q.prev - 1 : null, diff: q.prev ? q.ext.price - q.prev : null, src: '거래소 · ' + (q.ext.type || '장외'), sub: '정규장 종가 $' + q.price.toFixed(2) };
    }
    const small = krReg && f && fx ? '해외 선물 ' + Math.round(f.usd * fx).toLocaleString('ko-KR') + '원 · 24시간' : undefined;
    return { p: q.price, cur: kr ? 'KRW' : 'USD', chg: q.pct != null ? q.pct / 100 : null, diff: q.diff, src: '거래소' + (q.session ? ' · ' + q.session : ''), sub: small };
  }
  // 거래소 시세를 아직 못 받았을 때: 선물가만 있으면 선물가
  if (f && !(kr && krRegularNow())) {
    if (kr) { if (fx) return { p: Math.round(f.usd * fx), cur: 'KRW', chg: null, diff: null, src: '해외 선물 · 24시간' }; }
    else return { p: f.usd, cur: 'USD', chg: null, diff: null, src: '해외 선물 · 24시간' };
  }
  return { p: null, cur: kr ? 'KRW' : 'USD', chg: null, diff: null, src: '' };
}

export function fmtPrice(p: number | null, cur: 'KRW' | 'USD') {
  if (p == null || !isFinite(p)) return '—';
  if (cur === 'KRW') return p.toLocaleString('ko-KR', { maximumFractionDigits: p < 100 && p % 1 ? 2 : 0 }) + '원';
  return '$' + p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: p < 1 ? 4 : 2 });
}

// 화면에 보이는 동안만 일정 간격으로 다시 불러와요.
export function useInterval(cb: () => void, ms: number | null) {
  useEffect(() => { if (ms == null) return; const t = setInterval(cb, ms); return () => clearInterval(t); }, [cb, ms]);
}

export function useTick(ms = 30000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set(x => x + 1), ms); return () => clearInterval(t); }, [ms]);
}
