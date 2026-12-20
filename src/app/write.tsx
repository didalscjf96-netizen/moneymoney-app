import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C } from '@/lib/theme';
import { cmWrite, cmEdit, cmPost, CATS } from '@/lib/cm';
import { Button, Chips, Field } from '@/components/ui';

const CAT_ITEMS = Object.entries(CATS).map(([k, label]) => ({ k, label }));

export default function Write() {
  const p = useLocalSearchParams<{ b?: string; sn?: string; id?: string; pw?: string }>();
  const editing = !!p.id;
  const talk = !!p.b && p.b !== 'free';
  const [cat, setCat] = useState('free');
  const [n, setN] = useState('');
  const [pw, setPw] = useState(p.pw || '');
  const [t, setT] = useState('');
  const [x, setX] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('mm.nick').then(s => { if (s) setN(s); }).catch(() => {});
    if (editing && p.id) cmPost(String(p.id)).then(d => { setT(d.post.t); setX(d.post.x); setCat(d.post.c || 'free'); }).catch(() => {});
  }, []);

  const submit = async () => {
    setBusy(true);
    try {
      if (editing && p.id) {
        await cmEdit({ id: String(p.id), pw, t: t.trim(), x: x.trim(), c: cat });
        router.back();
      } else {
        const r = await cmWrite({ b: talk ? String(p.b) : 'free', c: talk ? undefined : cat, sn: talk ? String(p.sn || '') : undefined, n: n.trim(), t: t.trim(), x: x.trim(), pw });
        AsyncStorage.setItem('mm.nick', n.trim()).catch(() => {});
        router.replace({ pathname: '/post/[id]', params: { id: r.id } });
      }
    } catch (e: any) { Alert.alert(editing ? '수정하지 못했어요' : '올리지 못했어요', e.message); }
    setBusy(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: editing ? '글 수정' : talk ? (p.sn || '') + ' 토론방 글쓰기' : '글쓰기', headerLeft: () => <Pressable onPress={() => router.back()} hitSlop={8}><Text style={{ color: C.sub, fontSize: 16 }}>닫기</Text></Pressable> }} />
      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        {!talk && !editing ? <View style={{ marginHorizontal: -20, marginBottom: 12 }}><Chips items={CAT_ITEMS} value={cat} onChange={setCat} /></View> : null}
        {!editing ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Field label="닉네임" value={n} onChangeText={setN} placeholder="닉네임" maxLength={12} /></View>
            <View style={{ flex: 1 }}><Field label="비밀번호" value={pw} onChangeText={setPw} placeholder="4~32자" secureTextEntry maxLength={32} /></View>
          </View>
        ) : null}
        <Field label="제목" value={t} onChangeText={setT} placeholder="제목 (2~60자)" maxLength={60} />
        <TextInput value={x} onChangeText={setX} placeholder="내용을 써 주세요 (5~3,000자)" placeholderTextColor={C.faint} multiline maxLength={3000} textAlignVertical="top" style={st.body} />
        <View style={st.rules}>
          <Text style={st.rulesT}>글쓰기 전 확인해 주세요</Text>
          <Text style={st.rulesP}>욕설·비방, 음란물, 광고·도배, 개인정보가 담긴 글은 올릴 수 없어요. 신고가 3번 쌓이면 자동으로 가려지고, 운영자가 삭제할 수 있어요. 비밀번호는 나중에 글을 고치거나 지울 때 필요하니 기억해 두세요.</Text>
        </View>
        <Button title={busy ? '보내는 중…' : editing ? '수정하기' : '올리기'} onPress={submit} disabled={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  body: { backgroundColor: C.bg2, borderRadius: 12, padding: 14, minHeight: 220, fontSize: 15.5, color: C.text, lineHeight: 22 },
  rules: { backgroundColor: C.bg2, borderRadius: 12, padding: 12, marginTop: 14, marginBottom: 16 },
  rulesT: { fontSize: 12.5, fontWeight: '700', color: C.sub, marginBottom: 4 },
  rulesP: { fontSize: 12, color: C.muted, lineHeight: 18 },
});
