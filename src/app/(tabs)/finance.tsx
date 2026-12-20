import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { C, num } from '@/lib/theme';
import { getDeposits, getCards, type DepFeed, type CardData, type Card } from '@/lib/api';
import { n, won } from '@/lib/format';
import { Segment, Chips, Loading, Empty, haptic } from '@/components/ui';

type Tab = 'dep' | 'card';
type Kind = 'deposit' | 'saving';
const MONTHS = ['1', '3', '6', '12', '24', '36'];
const TAXES = [{ k: '0.154', label: '일반과세 15.4%' }, { k: '0.095', label: '세금우대 9.5%' }, { k: '0', label: '비과세' }];

const interest = (k: Kind, a: number, r: number, m: number) => (k === 'deposit' ? (a * r) / 100 * (m / 12) : ((a * r) / 100) * ((m * (m + 1)) / 2) / 12);

function NumIn({ value, onChange, suffix, placeholder }: { value: string; onChange: (v: string) => void; suffix?: string; placeholder?: string }) {
  return (
    <View style={st.numIn}>
      <TextInput value={value} onChangeText={t => onChange(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder={placeholder} placeholderTextColor={C.faint} style={[st.numInT, num]} />
      {suffix ? <Text style={st.suffix}>{suffix}</Text> : null}
    </View>
  );
}
const onlyInt = (v: string) => { const d = v.replace(/[^0-9]/g, ''); return d ? Number(d).toLocaleString('ko-KR') : ''; };
const toNum = (v: string) => Number(String(v).replace(/[^0-9.]/g, '')) || 0;

function DepositPanel() {
  const [R, setR] = useState<DepFeed | null>(null);
  const [err, setErr] = useState(false);
  const [kind, setKind] = useState<Kind>('deposit');
  const [mon, setMon] = useState('12');
  const [amt, setAmt] = useState('10,000,000');
  const [tax, setTax] = useState('0.154');
  const [basis, setBasis] = useState<'max' | 'base'>('max');
  const [more, setMore] = useState(false);
  useEffect(() => { getDeposits().then(setR).catch(() => setErr(true)); }, []);

  const rows = useMemo(() => {
    if (!R) return [];
    const L = (kind === 'deposit' ? R.deposit : R.saving) || [];
    const a = toNum(amt), t = Number(tax);
    return L.filter(x => x[basis] && x[basis][mon] != null).map(x => {
      const r = x[basis][mon]; const it = interest(kind, a, r, +mon); const tx = it * t;
      return { x, r, base: x.base && x.base[mon], it, tx, net: it - tx };
    }).sort((a, b) => b.net - a.net || (b.base ?? -1) - (a.base ?? -1));
  }, [R, kind, mon, amt, tax, basis]);

  if (err) return <Empty text="금리 자료를 불러오지 못했어요." />;
  if (!R) return <Loading />;
  const a = toNum(amt);
  const principal = kind === 'deposit' ? a : a * +mon;
  const top = rows[0];
  const shown = more ? rows : rows.slice(0, 10);
  return (
    <View>
      <View style={st.card}>
        <Segment items={[{ k: 'deposit', label: '예금' }, { k: 'saving', label: '적금' }]} value={kind} onChange={setKind} />
        <Text style={st.lab}>{kind === 'deposit' ? '예치 금액' : '월 납입액'}</Text>
        <NumIn value={amt} onChange={v => setAmt(onlyInt(v))} suffix="원" />
        <Text style={st.lab}>기간</Text>
        <View style={st.mrow}>{MONTHS.map(m => (
          <Pressable key={m} onPress={() => { haptic('select'); setMon(m); }} style={[st.mb, mon === m && st.mbOn]}><Text style={[st.mbT, mon === m && st.mbTOn]}>{m + '개월'}</Text></Pressable>
        ))}</View>
        <Text style={st.lab}>금리 기준</Text>
        <Segment items={[{ k: 'max', label: '최고금리' }, { k: 'base', label: '기본금리' }]} value={basis} onChange={setBasis} />
        <Text style={st.lab}>세금</Text>
        <Segment items={TAXES} value={tax} onChange={setTax} />
      </View>

      {top ? (
        <View style={st.best}>
          <Text style={st.bestK}>{'1위 ' + top.x.bank + ' · ' + top.x.name}</Text>
          <Text style={[st.bestV, num]}>{won(principal + top.net)}</Text>
          <Text style={st.bestS}>{'세후 실수령액 · 원금 ' + won(principal) + ' + 세후 이자 ' + won(top.net)}</Text>
        </View>
      ) : <Empty text="이 기간의 금리가 있는 상품이 없어요." />}

      {shown.map((o, i) => (
        <Pressable key={o.x.bank + o.x.name + i} disabled={!o.x.url} onPress={() => o.x.url && WebBrowser.openBrowserAsync(o.x.url).catch(() => {})} style={({ pressed }) => [st.drow, pressed && { backgroundColor: C.bg2 }]}>
          <Text style={[st.rank, num, i < 3 && { color: C.text }]}>{i + 1}</Text>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={st.dn} numberOfLines={1}>{o.x.name}</Text>
            <Text style={st.db}>{o.x.bank + ' · 세후 이자 ' + won(o.net)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[st.dr, num]}>{o.r.toFixed(2) + '%'}</Text>
            <Text style={[st.db, num]}>{won(principal + o.net)}</Text>
          </View>
        </Pressable>
      ))}
      {rows.length > 10 ? <Pressable onPress={() => setMore(!more)} style={st.moreB}><Text style={st.moreT}>{more ? '접기' : '나머지 ' + (rows.length - 10) + '개 보기'}</Text></Pressable> : null}
      <Text style={st.foot}>{(kind === 'deposit' ? '예치 금액' : '월 납입액 × ' + mon + '회 = 원금 ' + won(principal)) + ' 기준 · ' + (basis === 'max' ? '최고금리(우대조건 모두 충족)' : '기본금리') + ' · 세전 연 금리 단리, 세금은 이자에만 매겨요. · 출처 ' + (R.source || '금융감독원 금융상품통합비교공시') + (R.asOf ? ' · 기준일 ' + R.asOf.replace(/-/g, '.') : '')}</Text>
    </View>
  );
}

function usableRate(c: Card, k: string) {
  const r = (c.rates || {})[k] || 0; if (!r) return 0; if (c.discontinued) return 0; if ((c.estSectors || []).includes(k)) return 0;
  if (r >= 0.1) { const g = (c.groups || []).some(([ks]) => ks.includes(k)); if (!c.cap && !g) return 0; }
  return r;
}
function benefit(c: Card, SP: Record<string, number>, sectors: [string, string, number][]) {
  const v: Record<string, number> = {}; for (const [k] of sectors) v[k] = (SP[k] || 0) * usableRate(c, k);
  for (const [ks, cap] of c.groups || []) { const t = ks.reduce((a, k) => a + (v[k] || 0), 0); if (t > cap) ks.forEach(k => (v[k] *= cap / t)); }
  let sum = Object.values(v).reduce((a, b) => a + b, 0); if (c.cap) sum = Math.min(sum, c.cap); return { v, sum };
}
const perfNum = (c: Card) => { if (c.noPerf) return 0; const m = /(d+)만원/.exec(c.perf || ''); return m ? +m[1] * 10000 : null; };

function CardPanel() {
  const [D, setD] = useState<CardData | null>(null);
  const [err, setErr] = useState(false);
  const [type, setType] = useState<'credit' | 'check'>('credit');
  const [SP, setSP] = useState<Record<string, string>>({});
  const [more, setMore] = useState(false);
  useEffect(() => { getCards().then(setD).catch(() => setErr(true)); }, []);
  const SPn = useMemo(() => Object.fromEntries(Object.entries(SP).map(([k, v]) => [k, toNum(v)])), [SP]);
  const total = Object.values(SPn).reduce((a, b) => a + b, 0);

  const rank = useMemo(() => {
    if (!D) return [];
    const base = D.cards.filter(c => !c.discontinued && c.type === type);
    if (total > 0) return base.map(c => { const b = benefit(c, SPn, D.sectors); const pn = perfNum(c); return { c, ...b, pn, short: pn != null && total < pn }; }).filter(o => o.sum > 0)
      .sort((a, b) => (Number(a.short) - Number(b.short)) || (b.sum - a.sum) || ((a.c.fee ?? 1e9) - (b.c.fee ?? 1e9)));
    // 사용액을 안 넣었으면 사이트 기준 사용액으로 계산한 혜택 순위
    const def = Object.fromEntries(D.sectors.map(([k, , amt]) => [k, amt]));
    const dt = Object.values(def).reduce((a, b) => a + b, 0);
    return base.map(c => { const b = benefit(c, def, D.sectors); const pn = perfNum(c); return { c, ...b, pn, short: pn != null && dt < pn }; }).filter(o => o.sum > 0)
      .sort((a, b) => (Number(a.short) - Number(b.short)) || (b.sum - a.sum) || ((a.c.fee ?? 1e9) - (b.c.fee ?? 1e9)));
  }, [D, type, SPn, total]);

  if (err) return <Empty text="카드 자료를 불러오지 못했어요." />;
  if (!D) return <Loading />;
  const nm = (k: string) => (D.sectors.find(s => s[0] === k) || [k, k])[1];
  const shown = more ? rank.slice(0, 50) : rank.slice(0, 10);
  return (
    <View>
      <View style={st.card}>
        <Segment items={[{ k: 'credit', label: '신용카드' }, { k: 'check', label: '체크카드' }]} value={type} onChange={setType} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <Text style={[st.lab, { marginTop: 0 }]}>한 달 소비 패턴</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable onPress={() => setSP(Object.fromEntries(D.sectors.map(([k, , a]) => [k, a.toLocaleString('ko-KR')])))}><Text style={st.link}>기준 사용액</Text></Pressable>
            <Pressable onPress={() => setSP({})}><Text style={st.link}>비우기</Text></Pressable>
          </View>
        </View>
        <View style={st.sgrid}>
          {D.sectors.map(([k, label]) => (
            <View key={k} style={st.scell}>
              <Text style={st.slabel}>{label}</Text>
              <NumIn value={SP[k] || ''} onChange={v => setSP(p => ({ ...p, [k]: onlyInt(v) }))} suffix="원" placeholder="0" />
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
          <Text style={{ color: C.sub, fontSize: 13.5 }}>월 사용액 합계</Text><Text style={[num, { color: C.text, fontWeight: '700', fontSize: 14.5 }]}>{won(total)}</Text>
        </View>
      </View>
      <Text style={st.rh}>{total > 0 ? '내 소비 기준 예상 혜택 순위' : '카드 혜택 순위 · 사이트 기준 사용액'}</Text>
      {!rank.length ? <Empty text="이 사용액으로 계산되는 혜택이 있는 카드가 없어요." /> : null}
      {shown.map((o, i) => {
        const c = o.c;
        const parts = D.sectors.filter(([k]) => o.v[k] > 0).map(([k]) => nm(k) + ' ' + n(o.v[k]) + '원').join(' · ');
        const tags = [c.noPerf ? '실적 없음' : c.perf && c.perf !== '확인 필요' ? '실적 ' + c.perf.replace('전월 ', '') : '실적 확인 필요', c.fee == null ? '연회비 확인 필요' : c.fee ? '연회비 ' + won(c.fee) : '연회비 없음'];
        return (
          <View key={c.id} style={st.crow}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text style={[st.rank, num]}>{i + 1}</Text>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={st.dn}>{c.name}</Text>
                <Text style={st.db}>{c.issuer + ' · ' + tags.join(' · ')}</Text>
                {o.short ? <Text style={{ fontSize: 12, color: '#DD7D02', marginTop: 2 }}>넣은 사용액이 실적 기준보다 적어요</Text> : null}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[st.dr, num]}>{won(o.sum)}</Text>
                <Text style={st.db}>월 예상 혜택</Text>
              </View>
            </View>
            {parts ? <Text style={st.parts} numberOfLines={2}>{parts}</Text> : null}
          </View>
        );
      })}
      {rank.length > 10 ? <Pressable onPress={() => setMore(!more)} style={st.moreB}><Text style={st.moreT}>{more ? '접기' : '더 보기'}</Text></Pressable> : null}
      <Text style={st.foot}>{'예상 혜택이에요. 사이트 카드 순위와 같은 방식으로 영역별 혜택률과 월 한도만 반영했고, 선택형 혜택·실적 구간·결제 방식 조건은 카드마다 달라 실제 혜택과 다를 수 있어요. 발급 전 카드사 상품설명서를 확인하세요. · 카드 데이터 기준일 ' + String(D.checkedAt || D.asOf || '').replace(/-/g, '.')}</Text>
    </View>
  );
}

export default function Finance() {
  const [tab, setTab] = useState<Tab>('dep');
  return (
    <ScrollView style={{ backgroundColor: C.bg }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 }}>
        <Segment items={[{ k: 'dep', label: '예금·적금' }, { k: 'card', label: '카드' }]} value={tab} onChange={setTab} />
      </View>
      {tab === 'dep' ? <DepositPanel /> : <CardPanel />}
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 16, marginBottom: 14 },
  lab: { fontSize: 13, color: C.sub, fontWeight: '600', marginTop: 14, marginBottom: 6 },
  numIn: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg2, borderRadius: 11, paddingHorizontal: 12, height: 44 },
  numInT: { flex: 1, fontSize: 16, fontWeight: '600', color: C.text, paddingVertical: 0 },
  suffix: { color: C.muted, fontSize: 14, marginLeft: 6 },
  mrow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  mb: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, backgroundColor: C.bg2 },
  mbOn: { backgroundColor: C.text },
  mbT: { fontSize: 13, fontWeight: '600', color: C.sub },
  mbTOn: { color: '#fff' },
  best: { marginHorizontal: 20, backgroundColor: C.blueSoft, borderRadius: 18, padding: 18, marginBottom: 8 },
  bestK: { fontSize: 13, color: C.blue, fontWeight: '700' },
  bestV: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 4, letterSpacing: -0.5 },
  bestS: { fontSize: 12.5, color: C.sub, marginTop: 4 },
  drow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  rank: { width: 26, fontSize: 14, fontWeight: '800', color: C.faint },
  dn: { fontSize: 15, fontWeight: '600', color: C.text },
  db: { fontSize: 12.5, color: C.muted, marginTop: 2 },
  dr: { fontSize: 15.5, fontWeight: '700', color: C.text },
  moreB: { alignItems: 'center', paddingVertical: 14 },
  moreT: { color: C.sub, fontWeight: '600', fontSize: 14 },
  foot: { fontSize: 11.5, color: C.faint, lineHeight: 17, paddingHorizontal: 20, paddingVertical: 14 },
  link: { color: C.blue, fontSize: 13, fontWeight: '600' },
  sgrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  scell: { width: '48.5%', marginTop: 10 },
  slabel: { fontSize: 12.5, color: C.sub, marginBottom: 4, fontWeight: '600' },
  rh: { fontSize: 17, fontWeight: '800', color: C.text, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  crow: { paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  parts: { fontSize: 12, color: C.muted, marginTop: 6, marginLeft: 26, lineHeight: 17 },
});
