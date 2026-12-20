import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, num } from '@/lib/theme';
import { getQuote, getChart, type Quote, type ChartData } from '@/lib/api';
import { useLiveBoot, hasPerp } from '@/lib/live';
import { useStore } from '@/lib/store';
import { cmList, type CmItem } from '@/lib/cm';
import { n, isKR, ago } from '@/lib/format';
import { shownPrice, fmtPrice } from '@/lib/price';
import { Badge, Button, Pct, Segment, Loading, Empty, Gap, haptic } from '@/components/ui';
import { LineChart } from '@/components/Chart';

const RANGES = [{ k: '1d', label: '1일' }, { k: '1w', label: '1주' }, { k: '1mo', label: '1개월' }, { k: '1y', label: '1년' }];

export default function StockDetail() {
  useLiveBoot();
  const { code: rawCode, name: pname } = useLocalSearchParams<{ code: string; name?: string }>();
  const code = String(rawCode || '').toUpperCase();
  const kr = isKR(code);
  const [q, setQ] = useState<Quote | null>(null);
  const [qErr, setQErr] = useState(false);
  const [range, setRange] = useState('1d');
  const [chart, setChart] = useState<ChartData | null>(null);
  const [chartErr, setChartErr] = useState(false);
  const [talk, setTalk] = useState<CmItem[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { holdings, blocked, addRecent } = useStore();
  const held = holdings.find(h => h.code === code && h.mk === (kr ? 'kr' : 'us'));

  const loadQ = useCallback(async () => {
    try { const d = await getQuote(code); if (d.price == null) throw 0; setQ(d); setQErr(false); } catch { setQErr(true); }
  }, [code]);
  const loadTalk = useCallback(async () => {
    try { const d = await cmList('all', 1, '', 5, 's_' + code); setTalk(d.items || []); } catch { setTalk(p => p || []); }
  }, [code]);

  useEffect(() => { loadQ(); loadTalk(); }, [loadQ, loadTalk]);
  useFocusEffect(useCallback(() => { loadTalk(); }, [loadTalk]));
  useEffect(() => {
    const live = hasPerp(code) || (q && (q.live || (q.ext && q.ext.open)));
    const t = setInterval(loadQ, live ? 3000 : 30000);
    return () => clearInterval(t);
  }, [loadQ, q?.live, q?.ext?.open, code]);
  useEffect(() => { if (q?.name) addRecent({ code, name: q.name, mk: kr ? 'kr' : 'us' }); }, [q?.name]);

  useEffect(() => {
    let on = true; setChartErr(false);
    getChart(code, range, q?.reuters).then(d => { if (on) { setChart(d); } }).catch(() => { if (on) { setChart(null); setChartErr(true); } });
    return () => { on = false; };
  }, [code, range, q?.reuters]);

  const shown = shownPrice(code, q);
  const closes = useMemo(() => (chart?.bars || []).map(b => b.close).filter(v => isFinite(v)), [chart]);
  const chartUp = closes.length > 1 ? closes[closes.length - 1] >= closes[0] : (shown.chg || 0) >= 0;
  const name = q?.name || pname || code;
  const chgCol = shown.chg == null || shown.chg === 0 ? C.sub : shown.chg > 0 ? C.up : C.down;
  const m = (v: number | null | undefined) => fmtPrice(v ?? null, kr ? 'KRW' : 'USD');

  const onRefresh = async () => { setRefreshing(true); await Promise.all([loadQ(), loadTalk()]); setRefreshing(false); };
  const visibleTalk = (talk || []).filter(p => !blocked.includes(p.n));

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <ScrollView style={{ backgroundColor: C.bg }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <Text style={st.code}>{code + (q?.market ? ' · ' + q.market : kr ? ' · 국내' : '')}</Text>
          <Text style={st.name}>{name}</Text>
          {qErr && !q && shown.p == null ? (
            <Text style={st.err}>시세를 불러오지 못했어요.</Text>
          ) : (
            <>
              <Text style={[st.price, num]}>{shown.p != null ? fmtPrice(shown.p, shown.cur) : q ? '—' : '불러오는 중…'}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                {shown.diff != null ? <Text style={[num, { color: chgCol, fontSize: 15, fontWeight: '600' }]}>{(shown.diff > 0 ? '+' : '') + (shown.cur === 'KRW' ? n(shown.diff) + '원' : '$' + n(shown.diff, 2))}</Text> : null}
                <Pct v={shown.chg} size={15} />
                {shown.src ? <Badge text={shown.src} tone={shown.src.startsWith('해외') ? 'blue' : 'gray'} /> : null}
              </View>
              {shown.sub ? <Text style={st.subline}>{shown.sub}</Text> : null}
              {!kr && shown.p != null && q?.fx ? <Text style={st.subline}>{'약 ' + n(Math.round(shown.p * q.fx)) + '원 (원화 환산 추정치)'}</Text> : null}
            </>
          )}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <Button title={held ? '내 투자에서 수정' : '내 투자에 담기'} onPress={() => router.push({ pathname: '/holding', params: held ? { id: held.id } : { code, name, mk: kr ? 'kr' : 'us' } })} style={{ flex: 1 }} />
            <Button title="토론방에 쓰기" kind="gray" onPress={() => router.push({ pathname: '/write', params: { b: 's:' + code, sn: name } })} style={{ flex: 1 }} />
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, marginTop: 22 }}>
          <Segment items={RANGES} value={range} onChange={setRange} />
          <View style={{ marginTop: 14 }}>
            {chartErr ? <View style={{ height: 200, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.muted }}>이 기간의 차트를 불러오지 못했어요.</Text></View>
              : !chart ? <View style={{ height: 200 }}><Loading /></View>
              : <LineChart values={closes} color={chartUp ? C.up : C.down} />}
          </View>
          {chart?.kind ? <Text style={st.chartCap}>{chart.kind + ' · 거래소 시세 기준'}</Text> : null}
        </View>

        {q ? (
          <View style={st.stats}>
            {[['전일 종가', m(q.prev)], ['시가', m(q.open)], ['고가', m(q.high)], ['저가', m(q.low)], ['거래량', q.vol != null ? n(q.vol) : '—'], ['거래대금', q.value || '—']].map(([k, v]) => (
              <View key={k} style={st.stat}><Text style={st.statK}>{k}</Text><Text style={[st.statV, num]}>{v}</Text></View>
            ))}
          </View>
        ) : null}
        <Text style={st.foot}>{'출처 네이버 증권' + (q?.session ? ' · ' + q.session : '') + ' · 해외 선물 가격은 거래소 정식 시세가 아닌 추정 참고 정보예요.'}</Text>

        <Gap />
        <View style={{ paddingTop: 18 }}>
          <View style={st.talkHead}>
            <Text style={st.talkTitle}>{name + ' 토론방'}</Text>
            <Pressable onPress={() => router.push({ pathname: '/write', params: { b: 's:' + code, sn: name } })} hitSlop={8}><Text style={{ color: C.blue, fontWeight: '700', fontSize: 14 }}>글쓰기</Text></Pressable>
          </View>
          {talk == null ? <Loading /> : !visibleTalk.length ? <Empty text="아직 토론 글이 없어요." sub="첫 글을 남겨 보세요." /> : visibleTalk.map(p => (
            <Pressable key={p.id} onPress={() => { haptic(); router.push({ pathname: '/post/[id]', params: { id: p.id } }); }} style={({ pressed }) => [st.trow, pressed && { backgroundColor: C.bg2 }]}>
              <Text style={st.tt} numberOfLines={1}>{p.t}{p.nc ? <Text style={{ color: C.blue }}>{' [' + p.nc + ']'}</Text> : null}</Text>
              <Text style={st.tm}>{p.n + ' · ' + ago(p.ts) + ' · 조회 ' + (p.v || 0) + ' · 추천 ' + (p.l || 0)}</Text>
            </Pressable>
          ))}
          {visibleTalk.length ? (
            <Pressable onPress={() => router.push({ pathname: '/community', params: { board: code, sn: name } })} style={st.more}><Text style={{ color: C.sub, fontWeight: '600' }}>토론방 전체 보기</Text><Ionicons name="chevron-forward" size={16} color={C.sub} /></Pressable>
          ) : null}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </>
  );
}

const st = StyleSheet.create({
  code: { fontSize: 13, color: C.muted, fontWeight: '600' },
  name: { fontSize: 22, fontWeight: '800', color: C.text, marginTop: 2, letterSpacing: -0.4 },
  price: { fontSize: 32, fontWeight: '800', color: C.text, marginTop: 14, letterSpacing: -0.8 },
  err: { fontSize: 18, color: C.sub, marginTop: 16, fontWeight: '600' },
  subline: { fontSize: 12.5, color: C.muted, marginTop: 6 },
  chartCap: { fontSize: 11.5, color: C.faint, marginTop: 4, textAlign: 'right' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 20, marginTop: 18, backgroundColor: C.bg2, borderRadius: 14, paddingVertical: 6, paddingHorizontal: 14 },
  stat: { width: '50%', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, paddingRight: 10 },
  statK: { fontSize: 13, color: C.muted },
  statV: { fontSize: 13.5, color: C.text, fontWeight: '600' },
  foot: { fontSize: 11.5, color: C.faint, paddingHorizontal: 20, marginTop: 10, marginBottom: 18, lineHeight: 17 },
  talkHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 6 },
  talkTitle: { fontSize: 19, fontWeight: '800', color: C.text, letterSpacing: -0.4 },
  trow: { paddingHorizontal: 20, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  tt: { fontSize: 15, color: C.text, fontWeight: '500' },
  tm: { fontSize: 12, color: C.muted, marginTop: 4 },
  more: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 14 },
});
