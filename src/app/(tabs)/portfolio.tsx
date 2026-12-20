import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, num } from '@/lib/theme';
import { getQuote, getCoins, type Quote, type Coin } from '@/lib/api';
import { useLiveBoot, FX } from '@/lib/live';
import { useStore, type Holding } from '@/lib/store';
import { shownPrice, fmtPrice } from '@/lib/price';
import { n, won } from '@/lib/format';
import { Button, Empty, Pct, haptic } from '@/components/ui';

export default function Portfolio() {
  useLiveBoot();
  const { holdings, ready } = useStore();
  const [Q, setQ] = useState<Record<string, Quote | null>>({});
  const [coins, setCoins] = useState<Record<string, Coin>>({});
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    const codes = [...new Set(holdings.filter(h => h.mk !== 'coin').map(h => h.code))];
    const res = await Promise.all(codes.map(c => getQuote(c).then(q => [c, q] as const).catch(() => [c, null] as const)));
    if (res.length) setQ(prev => { const nx = { ...prev }; res.forEach(([c, q]) => { if (q || !(c in nx)) nx[c] = q; }); return nx; });
    if (holdings.some(h => h.mk === 'coin')) { try { const d = await getCoins(); setCoins(Object.fromEntries((d.items || []).map(c => [c.sym, c]))); } catch {} }
  }, [holdings]);
  useFocusEffect(useCallback(() => { refresh(); const t = setInterval(refresh, 15000); return () => clearInterval(t); }, [refresh]));

  type Calc = { h: Holding; price: number | null; cur: 'KRW' | 'USD'; src: string; value: number | null; cost: number; pl: number | null; plPct: number | null };
  const rows: Calc[] = holdings.map(h => {
    let price: number | null = null, cur: 'KRW' | 'USD' = 'KRW', src = '';
    if (h.mk === 'coin') { const c = coins[h.code]; price = c ? c.price : null; src = '업비트'; }
    else { const s = shownPrice(h.code, Q[h.code]); price = s.p; cur = h.mk === 'kr' ? 'KRW' : s.cur; src = s.src; if (h.mk === 'us') cur = 'USD'; }
    const k = cur === 'USD' ? FX : 1;
    const value = price != null && k ? price * h.qty * k : null;
    const cost = h.avg * h.qty * (h.mk === 'us' ? (FX || 0) : 1);
    const pl = value != null && cost ? value - cost : null;
    return { h, price, cur, src, value, cost, pl, plPct: pl != null && cost ? pl / cost : null };
  });
  const tv = rows.reduce((a, r) => a + (r.value || 0), 0);
  const tc = rows.reduce((a, r) => a + (r.h.qty * r.h.avg * (r.h.mk === 'us' ? FX || 0 : 1)), 0);
  const tpl = tv - tc;
  const missing = rows.filter(r => r.value == null).length;
  const plCol = (v: number | null) => (v == null || v === 0 ? C.text : v > 0 ? C.up : C.down);

  const onRefresh = async () => { setRefreshing(true); await refresh(); setRefreshing(false); };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList
        data={rows}
        keyExtractor={r => r.h.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View>
            <View style={st.sum}>
              <Text style={st.sumK}>총 평가금액</Text>
              <Text style={[st.sumV, num]}>{holdings.length ? won(tv) : '0원'}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, alignItems: 'center' }}>
                <Text style={[num, { fontSize: 15, fontWeight: '700', color: plCol(holdings.length ? tpl : 0) }]}>{holdings.length ? (tpl > 0 ? '+' : '') + won(tpl) : ''}</Text>
                {holdings.length && tc ? <Pct v={tpl / tc} size={15} /> : null}
              </View>
              <View style={st.sumRow}>
                <View style={{ flex: 1 }}><Text style={st.sumK2}>총 매수금액</Text><Text style={[st.sumV2, num]}>{won(tc)}</Text></View>
                <View style={{ flex: 1 }}><Text style={st.sumK2}>보유 종목</Text><Text style={[st.sumV2, num]}>{holdings.length + '개'}</Text></View>
              </View>
            </View>
            {holdings.length ? <View style={st.lh}><Text style={st.lhT}>보유 종목</Text><Pressable onPress={() => { haptic(); router.push('/holding'); }} style={st.add}><Ionicons name="add" size={16} color={C.blue} /><Text style={{ color: C.blue, fontWeight: '700', fontSize: 13.5 }}>종목 담기</Text></Pressable></View> : null}
          </View>
        }
        ListEmptyComponent={ready ? <Empty text="아직 담은 종목이 없어요." sub="보유 종목의 수량과 평균 매수가를 넣으면 24시간 실시간 시세로 평가손익을 계산해 드려요. 로그인 없이 이 기기에만 저장돼요." action={<Button title="종목 담기" onPress={() => router.push('/holding')} />} /> : undefined}
        renderItem={({ item: r }) => (
          <Pressable onPress={() => { haptic(); router.push({ pathname: '/holding', params: { id: r.h.id } }); }} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.bg2 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={st.name} numberOfLines={1}>{r.h.name}</Text>
              <Text style={[st.sub, num]}>{n(r.h.qty, r.h.qty % 1 ? 4 : 0) + (r.h.mk === 'coin' ? '개' : '주') + ' · 평균 ' + (r.h.mk === 'us' ? '$' + n(r.h.avg, 2) : won(r.h.avg))}</Text>
              <Pressable disabled={r.h.mk === 'coin'} onPress={() => router.push({ pathname: '/stock/[code]', params: { code: r.h.code, name: r.h.name } })} hitSlop={6}>
                <Text style={[st.sub, num]}>{'현재가 ' + fmtPrice(r.price, r.cur) + (r.src ? ' · ' + r.src : '')}</Text>
              </Pressable>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[st.val, num]}>{r.value != null ? won(r.value) : '—'}</Text>
              <Text style={[num, { fontSize: 13, fontWeight: '600', color: plCol(r.pl), marginTop: 2 }]}>{r.pl != null ? (r.pl > 0 ? '+' : '') + won(r.pl) : '시세 없음'}</Text>
              {r.plPct != null ? <Pct v={r.plPct} size={12.5} /> : null}
            </View>
          </Pressable>
        )}
        ListFooterComponent={holdings.length ? <Text style={st.foot}>{'현재가 기준: 해외 선물이 있는 종목은 24시간 선물가(국내 종목은 정규장에 거래소 시세), 나머지는 거래소 시세(미국 장외 포함), 코인은 업비트예요. 미국 종목은 평균 매수가를 달러로 넣고, 평가금액은 원/달러 환율로 원화 환산해요. 수수료·세금은 빠져 있어요.' + (missing ? ' 시세를 못 받은 ' + missing + '종목은 합계에서 빠졌어요.' : '')}</Text> : undefined}
      />
    </View>
  );
}

const st = StyleSheet.create({
  sum: { marginHorizontal: 20, marginTop: 8, backgroundColor: C.bg2, borderRadius: 18, padding: 18 },
  sumK: { fontSize: 13.5, color: C.sub, fontWeight: '600' },
  sumV: { fontSize: 28, fontWeight: '800', color: C.text, marginTop: 4, letterSpacing: -0.6 },
  sumRow: { flexDirection: 'row', marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  sumK2: { fontSize: 12.5, color: C.muted },
  sumV2: { fontSize: 15, fontWeight: '700', color: C.text, marginTop: 2 },
  lh: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 6 },
  lhT: { fontSize: 17, fontWeight: '800', color: C.text },
  add: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  name: { fontSize: 15.5, fontWeight: '700', color: C.text },
  sub: { fontSize: 12.5, color: C.muted, marginTop: 3 },
  val: { fontSize: 15.5, fontWeight: '700', color: C.text },
  foot: { fontSize: 11.5, color: C.faint, lineHeight: 17, paddingHorizontal: 20, paddingVertical: 16 },
});
