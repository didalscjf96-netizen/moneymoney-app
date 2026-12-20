import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { C, num } from '@/lib/theme';
import { loadSymbols, searchSymbols, getCoins, type Sym, type Coin } from '@/lib/api';
import { useStore } from '@/lib/store';
import { Button, Field, SearchBox, Segment, haptic } from '@/components/ui';

type Pick = { code: string; name: string; mk: 'kr' | 'us' | 'coin' };

export default function HoldingEdit() {
  const p = useLocalSearchParams<{ id?: string; code?: string; name?: string; mk?: string }>();
  const { holdings, saveHolding, removeHolding } = useStore();
  const editing = p.id ? holdings.find(h => h.id === p.id) : undefined;
  const [pick, setPick] = useState<Pick | null>(editing ? { code: editing.code, name: editing.name, mk: editing.mk } : p.code ? { code: String(p.code).toUpperCase(), name: p.name || String(p.code), mk: (p.mk as any) || 'kr' } : null);
  const [kind, setKind] = useState<'stock' | 'coin'>(editing?.mk === 'coin' ? 'coin' : 'stock');
  const [q, setQ] = useState('');
  const [syms, setSyms] = useState<Sym[]>([]);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [qty, setQty] = useState(editing ? String(editing.qty) : '');
  const [avg, setAvg] = useState(editing ? String(editing.avg) : '');

  useEffect(() => { loadSymbols().then(setSyms).catch(() => {}); getCoins().then(d => setCoins(d.items || [])).catch(() => {}); }, []);
  const results = useMemo(() => (kind === 'stock' ? searchSymbols(syms, q, 'all', 40) : []), [syms, q, kind]);
  const coinRes = useMemo(() => { const s = q.trim().toLowerCase(); const L = s ? coins.filter(c => c.ko.toLowerCase().includes(s) || c.sym.toLowerCase().includes(s)) : [...coins].sort((a, b) => b.vol24 - a.vol24); return L.slice(0, 40); }, [coins, q]);

  const save = () => {
    if (!pick) return Alert.alert('종목을 골라 주세요.');
    const qn = parseFloat(qty.replace(/,/g, '')), an = parseFloat(avg.replace(/,/g, ''));
    if (!(qn > 0)) return Alert.alert('수량을 0보다 크게 넣어 주세요.');
    if (!(an >= 0) || avg.trim() === '') return Alert.alert('평균 매수가를 넣어 주세요.');
    haptic();
    saveHolding({ id: editing?.id, code: pick.code, name: pick.name, mk: pick.mk, qty: qn, avg: an });
    router.back();
  };
  const del = () => Alert.alert('이 종목을 내 투자에서 지울까요?', pick?.name, [{ text: '취소', style: 'cancel' }, { text: '지우기', style: 'destructive', onPress: () => { if (editing) removeHolding(editing.id); router.back(); } }]);

  const unit = pick?.mk === 'us' ? '달러' : '원';
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: editing ? '보유 종목 수정' : '종목 담기', headerLeft: () => <Pressable onPress={() => router.back()} hitSlop={8}><Text style={{ color: C.sub, fontSize: 16 }}>닫기</Text></Pressable> }} />
      {!pick ? (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 10 }}>
            <Segment items={[{ k: 'stock', label: '주식' }, { k: 'coin', label: '코인' }]} value={kind} onChange={k => { setKind(k); setQ(''); }} />
            <SearchBox value={q} onChange={setQ} placeholder={kind === 'stock' ? '종목명·코드 검색' : '코인 이름·심볼 검색'} autoFocus />
          </View>
          {kind === 'stock' ? (
            <FlatList data={results} keyExtractor={s => s.mk + s.code} keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={st.hint}>{q ? '찾는 종목이 없어요.' : '담고 싶은 종목을 검색해 주세요.'}</Text>}
              renderItem={({ item }) => (
                <Pressable onPress={() => { haptic('select'); setPick({ code: item.code, name: item.name, mk: item.mk }); }} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.bg2 }]}>
                  <Text style={st.rn}>{item.name}</Text><Text style={st.rs}>{item.code + ' · ' + (item.market || '')}</Text>
                </Pressable>
              )} />
          ) : (
            <FlatList data={coinRes} keyExtractor={s => s.sym} keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable onPress={() => { haptic('select'); setPick({ code: item.sym, name: item.ko, mk: 'coin' }); }} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.bg2 }]}>
                  <Text style={st.rn}>{item.ko}</Text><Text style={st.rs}>{item.sym}</Text>
                </Pressable>
              )} />
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          <View style={st.picked}>
            <View style={{ flex: 1 }}><Text style={st.pn}>{pick.name}</Text><Text style={st.rs}>{pick.code + ' · ' + (pick.mk === 'kr' ? '국내' : pick.mk === 'us' ? '미국' : '코인')}</Text></View>
            {!editing && !p.code ? <Pressable onPress={() => setPick(null)}><Text style={{ color: C.blue, fontWeight: '600' }}>바꾸기</Text></Pressable> : null}
          </View>
          <Field label="수량" value={qty} onChangeText={setQty} keyboardType="decimal-pad" placeholder="예: 10" />
          <Field label={'평균 매수가 (' + unit + ')'} value={avg} onChangeText={setAvg} keyboardType="decimal-pad" placeholder={pick.mk === 'us' ? '예: 180.5' : '예: 70000'} />
          {!editing && holdings.some(h => h.code === pick.code && h.mk === pick.mk) ? <Text style={st.hint2}>이미 담은 종목이에요. 저장하면 수량을 더하고 평균 매수가를 다시 계산해요.</Text> : null}
          <Button title="저장" onPress={save} style={{ marginTop: 8 }} />
          {editing ? <Button title="내 투자에서 지우기" kind="danger" onPress={del} style={{ marginTop: 10 }} /> : null}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  row: { paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  rn: { fontSize: 15.5, fontWeight: '600', color: C.text },
  rs: { fontSize: 12.5, color: C.muted, marginTop: 2 },
  hint: { textAlign: 'center', color: C.muted, marginTop: 40, fontSize: 14 },
  hint2: { color: C.muted, fontSize: 12.5, marginBottom: 10 },
  picked: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg2, borderRadius: 14, padding: 14, marginBottom: 18 },
  pn: { fontSize: 17, fontWeight: '800', color: C.text },
});
