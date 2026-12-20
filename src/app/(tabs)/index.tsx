import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { C, num } from '@/lib/theme';
import { getCoins, getNews, type Coin, type News } from '@/lib/api';
import { FEAT, REF, MOVERS, moversAt, moversVenues, featAt, useLiveBoot, refreshLive, featChg, FX, BASIS } from '@/lib/live';
import { n, won, hms, ago, bigWon } from '@/lib/format';
import { Section, Pct, Gap, Empty, Loading, haptic, Note } from '@/components/ui';
import { Spark } from '@/components/Chart';

const FEATURED = ['SMSN', 'SKHX', 'HYUNDAI'];
const INDICES = ['KR200', 'XYZ100', 'SP500'];

function FeatCard({ sym }: { sym: string }) {
  const x = FEAT[sym];
  const c = featChg(sym);
  const sp = REF[sym]?.spark;
  const price = !x ? '—' : x.g === 'i' ? n(x.px, 2) : FX ? won(x.px * FX) : '$' + n(x.px, 2);
  const go = () => { haptic(); if (x?.code) router.push({ pathname: '/stock/[code]', params: { code: x.code, name: x.ko } }); };
  return (
    <Pressable onPress={go} disabled={!x?.code} style={({ pressed }) => [st.fc, pressed && { backgroundColor: C.pressed }]}>
      <Text style={st.fcName} numberOfLines={1}>{x?.ko || '—'}</Text>
      <Text style={[st.fcPrice, num]} numberOfLines={1} adjustsFontSizeToFit>{price}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
        <Pct v={c} size={13} />
      </View>
      {sp && sp.length > 2 ? <View style={{ marginTop: 8 }}><Spark values={[...sp, x?.px ?? sp[sp.length - 1]]} w={84} h={26} color={c != null && c < 0 ? C.down : c ? C.up : C.muted} /></View> : null}
    </Pressable>
  );
}

function IndexRow({ sym, last }: { sym: string; last?: boolean }) {
  const x = FEAT[sym]; const c = featChg(sym);
  const diff = x && c != null ? x.px - x.px / (1 + c) : null;
  return (
    <View style={[st.irow, !last && st.line]}>
      <Text style={st.iname}>{x?.ko || sym}</Text>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[st.iprice, num]}>{x ? n(x.px, 2) : '—'}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {diff != null ? <Text style={[num, { fontSize: 12.5, color: diff > 0 ? C.up : diff < 0 ? C.down : C.sub }]}>{(diff > 0 ? '+' : '') + n(diff, 2)}</Text> : null}
          <Pct v={c} size={12.5} />
        </View>
      </View>
    </View>
  );
}

function MoverList({ dir }: { dir: 'up' | 'dn' }) {
  const L = dir === 'up' ? MOVERS.filter(x => x.c > 0).sort((a, b) => b.c - a.c).slice(0, 5) : MOVERS.filter(x => x.c < 0).sort((a, b) => a.c - b.c).slice(0, 5);
  return (
    <View style={{ flex: 1 }}>
      <Text style={[st.mvh, { color: dir === 'up' ? C.up : C.down }]}>{dir === 'up' ? '급등' : '급락'}</Text>
      {!MOVERS.length ? <Text style={st.muted}>불러오는 중…</Text> : !L.length ? <Text style={st.muted}>{dir === 'up' ? '지금 오른 종목이 없어요.' : '지금 내린 종목이 없어요.'}</Text> : L.map((x, i) => (
        <Pressable key={x.code} onPress={() => { haptic(); router.push({ pathname: '/stock/[code]', params: { code: x.code, name: x.name } }); }} style={({ pressed }) => [st.mvrow, pressed && { opacity: 0.6 }]}>
          <Text style={[st.mvn, num]}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={st.mvname} numberOfLines={1}>{x.name}</Text>
            <Text style={[st.mvp, num]}>{'$' + n(x.p, x.p >= 1000 ? 1 : x.p >= 1 ? 2 : 4)}</Text>
          </View>
          <Pct v={x.c} size={13} />
        </Pressable>
      ))}
    </View>
  );
}

export default function Home() {
  useLiveBoot();
  const [coins, setCoins] = useState<Coin[] | null>(null);
  const [news, setNews] = useState<News[] | null>(null);
  const [srcName, setSrc] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const [c, nw] = await Promise.allSettled([getCoins(), getNews()]);
    if (c.status === 'fulfilled') setCoins(c.value.items || []); else setCoins(p => p || []);
    if (nw.status === 'fulfilled') { setNews(nw.value.items || []); const m: Record<string, string> = {}; (nw.value.sources || []).forEach(s => { m[s.id] = s.name; }); setSrc(m); } else setNews(p => p || []);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await Promise.all([load(), refreshLive()]); setRefreshing(false); };

  const major = coins ? (['BTC', 'ETH', 'XRP', 'SOL'].map(s => coins.find(c => c.sym === s)).filter(Boolean) as Coin[]) : [];
  const basisKr = BASIS.kr || '국내 정규장 마감 시점 선물가';
  return (
    <ScrollView style={{ backgroundColor: C.bg }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.muted} />}>
      <View style={st.liveRow}>
        <View style={st.dot} /><Text style={st.liveT}>{'24시간 실시간' + (featAt ? ' · ' + hms(featAt) + ' 갱신' : '')}</Text>
      </View>
      <View style={st.fgrid}>{FEATURED.map(s => <FeatCard key={s} sym={s} />)}</View>
      <View style={{ paddingHorizontal: 20, marginTop: 6 }}>
        {INDICES.map((s, i) => <IndexRow key={s} sym={s} last={i === INDICES.length - 1} />)}
      </View>
      <Text style={st.cap}>{'해외 거래소 무기한 선물 가격 기준 · 원화는 달러 선물가에 원/달러 환율을 곱한 추정치 · 변동은 ' + basisKr + ' 대비'}</Text>

      <Gap />
      <Section title="실시간 급등·급락" sub="해외 주식 추종 무기한 선물의 24시간 변동률">
        <View style={{ flexDirection: 'row', paddingHorizontal: 20, gap: 18, paddingTop: 4 }}>
          <MoverList dir="up" />
          <MoverList dir="dn" />
        </View>
        <Text style={st.cap}>{(moversVenues.length ? '해외 거래소 ' + moversVenues.join('·') + ' 기준 · ' : '') + '거래대금 5만 달러 이상 ' + MOVERS.length + '종목' + (moversAt ? ' · ' + hms(moversAt) + ' 갱신' : '') + ' · 거래소 정식 시세가 아닌 추정 참고 정보예요.'}</Text>
      </Section>

      <Gap />
      <Section title="주요 코인" sub="업비트 원화 마켓 · 전일 종가(오전 9시) 대비" right={<Pressable onPress={() => router.push({ pathname: '/market', params: { cat: 'coin' } })}><Text style={st.more}>더보기</Text></Pressable>}>
        {coins == null ? <Loading /> : !major.length ? <Empty text="코인 시세를 불러오지 못했어요." /> : major.map((c, i) => (
          <View key={c.sym} style={[st.crow, i < major.length - 1 && st.line]}>
            <View style={{ flex: 1 }}><Text style={st.cname}>{c.ko}</Text><Text style={st.csym}>{c.sym}</Text></View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[st.cprice, num]}>{won(c.price)}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}><Pct v={c.chg} size={12.5} /><Text style={[num, { fontSize: 12.5, color: C.muted }]}>{bigWon(c.vol24)}</Text></View>
            </View>
          </View>
        ))}
      </Section>

      <Gap />
      <Section title="최신 뉴스" sub="SEC · 연준 · 한국은행 공식 발표">
        {news == null ? <Loading /> : !news.length ? <Empty text="뉴스를 불러오지 못했어요." /> : news.slice(0, 8).map((it, i) => {
          const ko = it.lang === 'ko' ? it.title : it.ko || it.title;
          return (
            <Pressable key={it.link + i} onPress={() => WebBrowser.openBrowserAsync(it.link).catch(() => {})} style={({ pressed }) => [st.nrow, i < 7 && st.line, pressed && { backgroundColor: C.bg2 }]}>
              <Text style={st.ntitle} numberOfLines={2}>{ko}</Text>
              {it.lang !== 'ko' ? <Text style={st.nen} numberOfLines={1}>{it.title}</Text> : null}
              <Text style={st.nmeta}>{(srcName[it.src] || it.src) + ' · ' + ago(it.at)}</Text>
            </Pressable>
          );
        })}
      </Section>
      <Note>머니머니의 시세는 참고용 정보이며 투자 권유가 아니에요.</Note>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  liveRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 6, gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#00C471' },
  liveT: { fontSize: 12.5, color: C.muted, fontWeight: '600' },
  fgrid: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginTop: 12 },
  fc: { flex: 1, backgroundColor: C.bg2, borderRadius: 16, padding: 13 },
  fcName: { fontSize: 13.5, color: C.sub, fontWeight: '600' },
  fcPrice: { fontSize: 17, fontWeight: '800', color: C.text, marginTop: 6, letterSpacing: -0.3 },
  irow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  iname: { fontSize: 15.5, fontWeight: '600', color: C.text },
  iprice: { fontSize: 16, fontWeight: '700', color: C.text },
  cap: { fontSize: 11.5, color: C.faint, lineHeight: 17, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  mvh: { fontSize: 14, fontWeight: '800', marginBottom: 6 },
  mvrow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 6 },
  mvn: { width: 14, fontSize: 13, color: C.faint, fontWeight: '700' },
  mvname: { fontSize: 13.5, fontWeight: '600', color: C.text },
  mvp: { fontSize: 12, color: C.muted, marginTop: 1 },
  muted: { fontSize: 12.5, color: C.muted, paddingVertical: 8 },
  more: { fontSize: 13.5, color: C.blue, fontWeight: '600' },
  crow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, paddingVertical: 12 },
  cname: { fontSize: 15.5, fontWeight: '600', color: C.text },
  csym: { fontSize: 12, color: C.muted, marginTop: 2 },
  cprice: { fontSize: 15.5, fontWeight: '700', color: C.text },
  nrow: { paddingHorizontal: 20, paddingVertical: 12 },
  ntitle: { fontSize: 15, fontWeight: '600', color: C.text, lineHeight: 21 },
  nen: { fontSize: 12.5, color: C.muted, marginTop: 3 },
  nmeta: { fontSize: 12, color: C.faint, marginTop: 5 },
});
