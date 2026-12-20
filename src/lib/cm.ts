// 커뮤니티 API(/api/cm). 쓰기는 웹사이트와 같은 출처 헤더가 필요해요(서버가 다른 곳의 요청을 막아요).
import { getJSON, postJSON, SITE } from './api';

export type CmItem = { id: string; b: string; c: string; sn: string; n: string; t: string; ts: number; nc: number; l: number; v: number };
export type CmComment = { id: string; n?: string; x?: string; ts: number; hd?: number };
export type CmPost = { id: string; b: string; c: string; sn: string; n: string; t: string; x: string; ts: number; e: number; l: number; v: number; cm: CmComment[] };
export type CmList = { ok: true; items: CmItem[]; total: number; page: number; pages: number; notice: { id: string; t: string; ts: number } | null };

export const CATS: Record<string, string> = { stock: '주식', coin: '코인', dep: '예금·적금', card: '카드', free: '자유' };
export const TABS: { k: string; label: string }[] = [
  { k: 'all', label: '전체' }, { k: 'stock', label: '주식' }, { k: 'coin', label: '코인' }, { k: 'dep', label: '예금·적금' },
  { k: 'card', label: '카드' }, { k: 'free', label: '자유' }, { k: 'talk', label: '종목토론' }, { k: 'pop', label: '인기글' },
];
const ORIGIN = { Origin: SITE };

export function cmList(tab: string, page = 1, q = '', n = 30, board?: string) {
  const p = new URLSearchParams({ a: 'list', b: board || 'all', p: String(page), n: String(n), nt: '1' });
  if (!board) { if (tab === 'pop') p.set('s', 'pop'); else if (tab !== 'all') p.set('c', tab); }
  if (q) p.set('q', q);
  return getJSON<CmList>('/api/cm?' + p.toString());
}
export const cmPost = (id: string) => getJSON<{ ok: true; post: CmPost; prev: { id: string; t: string } | null; next: { id: string; t: string } | null }>('/api/cm?a=post&id=' + encodeURIComponent(id));
const send = (body: any) => postJSON<any>('/api/cm', body, ORIGIN);
export const cmView = (id: string) => send({ a: 'view', id });
export const cmWrite = (d: { b: string; c?: string; sn?: string; n: string; t: string; x: string; pw: string }) => send({ a: 'write', ...d });
export const cmEdit = (d: { id: string; pw: string; t: string; x: string; c?: string }) => send({ a: 'edit', ...d });
export const cmCheck = (id: string, pw: string) => send({ a: 'check', id, pw });
export const cmDelete = (id: string, pw: string) => send({ a: 'del', id, pw });
export const cmComment = (d: { id: string; n: string; x: string; pw: string }) => send({ a: 'cmt', ...d });
export const cmCommentDelete = (id: string, cid: string, pw: string) => send({ a: 'cdel', id, cid, pw });
export const cmLike = (id: string) => send({ a: 'like', id });
export const cmReport = (id: string, cid?: string) => send({ a: 'report', id, ...(cid ? { cid } : {}) });

export function boardLabel(b: string, c: string, sn?: string) {
  if (b === 'free') return CATS[c] || '자유';
  return sn ? sn + ' 토론' : '종목토론';
}
export const boardCode = (b: string) => (b && b !== 'free' ? b.replace(/^s[:_]/, '') : '');
