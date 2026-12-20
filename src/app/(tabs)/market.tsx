import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C, num } from '@/lib/theme';
import { loadSymbols, searchSymbols, getCoins, type Sym, type Coin } from '@/lib/api';
import { useLiveBoot, MOVERS, PERP_MAP, perpOf, FX } from '@/lib/live';
import { useStore } from '@/lib/store';
import { n, won, bigWon } from '@/lib/format';
import { Chips, SearchBox, Empty, Loading, Pct, haptic, Badge } from '@/components/ui';
import { krRegularNow } from '@/lib/price';

type Cat = 'all' | 'kr' | 'us' | 'coin';
const CATS: { k: Cat; label: string }[] = [{ k: 'all', label: '전체' }, { k: 'kr', label: '국내' }, { k: 'us', label: '미국' }, { k: 'coin', label: '코인' }];

export function SymRow({ s, onPress }: { s: Sym; onPress?: () => void }) {
  const f = perpOf(s.code);
  const showFut = f && !(s.mk === 'kr' && krRegularNow());
  return (
    <Pressable onPress={onPress || (() => { haptic(); router.push({ pathname: '/stock/[code]', params: { code: s.code, name: s.name } }); })} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.bg2 }]}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={st.name} numberOfLines={1}>{s.name}</Text>
        <Text style={st.sub} numberOfLines={1}>{s.code + ' · ' + (s.market || (s.mk === 'kr' ? '국내' : '미국'))}</Text>
      </View>
      {showFut && f ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[st.price, num]}>{s.mk === 'kr' ? (FX ? won(f.usd * FX) : '$' + n(f.usd, 2)) : '$' + n(f.usd, f.usd < 1 ? 4 : 2)}</Text>
          <Text style={st.fut}>해외 선물 · 24시간</Text>
        </View>
      ) : PERP_MAP[s.code] ? <Text style={st.fut}>정규장 · 거래소 시세</Text> : null}
    </Pressable>
  );
}

export default function Market() {
  useLiveBoot();
  const params = useLocalSearchParams<{ cat?: string }>();
  const [cat, setCat] = useState<Cat>((params.cat as Cat) || 'all');
  useEffect(() => { if (params.cat && CATS.some(c => c.k === params.cat)) setCat(params.cat as Cat); }, [params.cat]);
  const [q, setQ] = useState('');
  const [syms, setSyms] = useState<Sym[] | null>(null);
  const [err, setErr] = useState(false);
  const [coins, setCoins] = useState<Coin[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { recent } = useStore();

  useEffect(() => { loadSymbols().then(setSyms).catch(() => setErr(true)); }, []);
  const loadCoins = async () => { try { const d = await getCoins(); setCoins(d.items || []); } catch { setCoins(p => p || []); } };
  useEffect(() => { if (cat === 'coin' && !coins) loadCoins(); }, [cat]);

  const results = useMemo(() => {
    if (!syms || cat === 'coin') return [];
    if (q.trim()) return searchSymbols(syms, q, cat === 'all' ? 'all' : cat, 80);
    return [];
  }, [syms, q, cat]);

  const coinList = useMemo(() => {
    if (!coins) return [];
    const s = q.trim().toLowerCase();
    const L = s ? coins.filter(c => c.ko.toLowerCase().includes(s) || c.sym.toLowerCase().includes(s)) : [...coins].sort((a, b) => b.vol24 - a.vol24);
    return L.slice(0, 100);
  }, [coins, q]);

  // 검색어가 없을 때: 24시간 거래대금이 큰 선물 종목
  const popular = useMemo(() => {
    const L = [...MOVERS].sort((a, b) => b.q - a.q).filter(x => cat === 'all' || (cat === 'kr' ? x.kr : !x.kr)).slice(0, 30);
    return L;
  }, [MOVERS.length, cat, MOVERS[0]?.q]);

  const onRefresh = async () => { setRefreshing(true); if (cat === 'coin') await loadCoins(); if (!syms) { try { setSyms(await loadSymbols()); setErr(false); } catch {} } setRefreshing(false); };

  const header = (
    <View>
      <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 4 }}>
        <SearchBox value={q} onChange={setQ} placeholder={cat === 'coin' ? '코인 이름·심볼 검색' : '종목명·코드 검색 (예: 삼성전자, NVDA)'} />
      </View>
      <Chips items={CATS} value={cat} onChange={setCat} />
    </View>
  );

  if (cat === 'coin') {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {header}
        {coins == null ? <Loading /> : (
          <FlatList data={coinList} keyExtractor={c => c.sym} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListHeaderComponent={<Text style={st.lh}>{q ? '검색 결과 ' + coinList.length + '개' : '거래대금 상위 코인 · 업비트'}</Text>}
            ListEmptyComponent={<Empty text="찾는 코인이 없어요." />}
            renderItem={({ item: c }) => (
              <View style={st.row}>
                <View style={{ flex: 1 }}><Text style={st.name}>{c.ko}{c.warn ? '  ' : ''}</Text><Text style={st.sub}>{c.sym + ' · 거래대금 ' + bigWon(c.vol24)}</Text></View>
                <View style={{ alignItems: 'flex-end' }}><Text style={[st.price, num]}>{won(c.price)}</Text><Pct v={c.chg} size={12.5} /></View>
              </View>
            )} />
        )}
      </View>
    );
  }

  const searching = !!q.trim();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {header}
      {err ? <Empty text="종목 목록을 불러오지 못했어요." sub="아래로 당겨 다시 시도해 주세요." /> : !syms ? <Loading /> : searching ? (
        <FlatList data={results} keyExtractor={s => s.mk + s.code} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          ListHeaderComponent={<Text style={st.lh}>{'검색 결과 ' + results.length + (results.length >= 80 ? '+' : '') + '개'}</Text>}
          ListEmptyComponent={<Empty text="찾는 종목이 없어요." sub="종목명이나 코드로 다시 검색해 보세요." />}
          renderItem={({ item }) => <SymRow s={item} />} />
      ) : (
        <FlatList data={popular} keyExtractor={s => s.code} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={
            <View>
              {recent.length ? (
                <View style={{ paddingBottom: 6 }}>
                  <Text style={st.lh}>최근 본 종목</Text>
                  <FlatList horizontal showsHorizontalScrollIndicator={false} data={recent.filter(r => r.mk !== 'coin')} keyExtractor={r => r.mk + r.code} contentContainerStyle={{ paddingHorizontal: 20, gap: 6 }}
                    renderItem={({ item }) => (
                      <Pressable onPress={() => router.push({ pathname: '/stock/[code]', params: { code: item.code, name: item.name } })} style={st.recent}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: C.text }}>{item.name}</Text>
                      </Pressable>
                    )} />
                </View>
              ) : null}
              <Text style={st.lh}>거래대금 상위 · 24시간 해외 선물</Text>
            </View>
          }
          ListEmptyComponent={<Empty text="종목명이나 코드를 검색해 보세요." sub={'국내 ' + n(syms.filter(s => s.mk === 'kr').length) + '개 · 미국 ' + n(syms.filter(s => s.mk === 'us').length) + '개 종목을 찾을 수 있어요.'} />}
          renderItem={({ item: x, index }) => (
            <Pressable onPress={() => { haptic(); router.push({ pathname: '/stock/[code]', params: { code: x.code, name: x.name } }); }} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.bg2 }]}>
              <Text style={[st.rank, num]}>{index + 1}</Text>
              <View style={{ flex: 1, paddingRight: 10 }}><Text style={st.name} numberOfLines={1}>{x.name}</Text><Text style={st.sub}>{x.code + (x.kr ? ' · 국내' : ' · 미국')}</Text></View>
              <View style={{ alignItems: 'flex-end' }}><Text style={[st.price, num]}>{'$' + n(x.p, x.p >= 1 ? 2 : 4)}</Text><Pct v={x.c} size={12.5} /></View>
            </Pressable>
          )} />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  name: { fontSize: 15.5, fontWeight: '600', color: C.text },
  sub: { fontSize: 12.5, color: C.muted, marginTop: 2 },
  price: { fontSize: 15.5, fontWeight: '700', color: C.text },
  fut: { fontSize: 11, color: C.faint, marginTop: 2 },
  lh: { fontSize: 13, color: C.muted, fontWeight: '600', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6 },
  rank: { width: 24, fontSize: 13.5, color: C.faint, fontWeight: '700' },
  recent: { backgroundColor: C.bg2, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
});
