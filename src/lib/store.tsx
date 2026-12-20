// 앱 안에서만 저장하는 데이터: 내 투자, 차단한 작성자, 최근 본 종목. 로그인 없이 기기(AsyncStorage)에만 남아요.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Holding = { id: string; code: string; name: string; mk: 'kr' | 'us' | 'coin'; qty: number; avg: number };
export type Recent = { code: string; name: string; mk: 'kr' | 'us' | 'coin' };

type Ctx = {
  ready: boolean;
  holdings: Holding[];
  saveHolding: (h: Omit<Holding, 'id'> & { id?: string }) => void;
  removeHolding: (id: string) => void;
  blocked: string[];
  block: (nick: string) => void;
  unblock: (nick: string) => void;
  recent: Recent[];
  addRecent: (r: Recent) => void;
};
const C = createContext<Ctx | null>(null);
const K = { pf: 'mm.portfolio.v1', bl: 'mm.blocked.v1', rc: 'mm.recent.v1' };

async function read<T>(k: string, d: T): Promise<T> { try { const s = await AsyncStorage.getItem(k); return s ? JSON.parse(s) : d; } catch { return d; } }
const write = (k: string, v: any) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [holdings, setH] = useState<Holding[]>([]);
  const [blocked, setB] = useState<string[]>([]);
  const [recent, setR] = useState<Recent[]>([]);
  useEffect(() => { (async () => {
    const [h, b, r] = await Promise.all([read<Holding[]>(K.pf, []), read<string[]>(K.bl, []), read<Recent[]>(K.rc, [])]);
    setH(Array.isArray(h) ? h : []); setB(Array.isArray(b) ? b : []); setR(Array.isArray(r) ? r : []); setReady(true);
  })(); }, []);

  const saveHolding = useCallback((h: Omit<Holding, 'id'> & { id?: string }) => {
    setH(prev => {
      let next: Holding[];
      if (h.id) next = prev.map(x => (x.id === h.id ? { ...x, ...h, id: h.id } : x));
      else {
        const same = prev.find(x => x.code === h.code && x.mk === h.mk);
        if (same) { // 같은 종목을 다시 담으면 평균 매수가를 수량으로 가중 평균해요.
          const qty = same.qty + h.qty; const avg = qty ? (same.qty * same.avg + h.qty * h.avg) / qty : h.avg;
          next = prev.map(x => (x.id === same.id ? { ...x, qty, avg } : x));
        } else next = [...prev, { ...h, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }];
      }
      write(K.pf, next); return next;
    });
  }, []);
  const removeHolding = useCallback((id: string) => setH(prev => { const n = prev.filter(x => x.id !== id); write(K.pf, n); return n; }), []);
  const block = useCallback((nick: string) => setB(prev => { if (!nick || prev.includes(nick)) return prev; const n = [...prev, nick]; write(K.bl, n); return n; }), []);
  const unblock = useCallback((nick: string) => setB(prev => { const n = prev.filter(x => x !== nick); write(K.bl, n); return n; }), []);
  const addRecent = useCallback((r: Recent) => setR(prev => { const n = [r, ...prev.filter(x => !(x.code === r.code && x.mk === r.mk))].slice(0, 12); write(K.rc, n); return n; }), []);

  const v = useMemo(() => ({ ready, holdings, saveHolding, removeHolding, blocked, block, unblock, recent, addRecent }), [ready, holdings, blocked, recent, saveHolding, removeHolding, block, unblock, addRecent]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function useStore() { const c = useContext(C); if (!c) throw new Error('StoreProvider missing'); return c; }
