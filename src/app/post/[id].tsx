import React, { useCallback, useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, num } from '@/lib/theme';
import { cmPost, cmView, cmLike, cmReport, cmDelete, cmComment, cmCommentDelete, boardLabel, boardCode, type CmPost } from '@/lib/cm';
import { useStore } from '@/lib/store';
import { ago, ymd, hm } from '@/lib/format';
import { Loading, Empty, Button, haptic } from '@/components/ui';

function askPassword(title: string, cb: (pw: string) => void) {
  if (Platform.OS === 'ios') Alert.prompt(title, '글을 쓸 때 정한 비밀번호를 넣어 주세요.', [{ text: '취소', style: 'cancel' }, { text: '확인', onPress: (pw?: string) => cb(pw || '') }], 'secure-text');
  else cb('');
}

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pid = String(id || '');
  const [post, setPost] = useState<CmPost | null>(null);
  const [nav, setNav] = useState<{ prev: { id: string; t: string } | null; next: { id: string; t: string } | null }>({ prev: null, next: null });
  const [err, setErr] = useState('');
  const [liked, setLiked] = useState(false);
  const { blocked, block } = useStore();
  const [cn, setCn] = useState('');
  const [cpw, setCpw] = useState('');
  const [cx, setCx] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try { const d = await cmPost(pid); setPost(d.post); setNav({ prev: d.prev, next: d.next }); setErr(''); }
    catch (e: any) { setErr(e?.data?.msg || e?.message || '글을 불러오지 못했어요.'); }
  }, [pid]);

  useEffect(() => {
    (async () => {
      const k = 'mm.viewed.' + pid;
      try { if (!(await AsyncStorage.getItem(k))) { await cmView(pid); await AsyncStorage.setItem(k, '1'); } } catch {}
      try { setLiked(!!(await AsyncStorage.getItem('mm.liked.' + pid))); } catch {}
      try { const s = await AsyncStorage.getItem('mm.nick'); if (s) setCn(s); } catch {}
      load();
    })();
  }, [pid, load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const report = (cid?: string) => Alert.alert(cid ? '이 댓글을 신고할까요?' : '이 글을 신고할까요?', '신고가 3번 쌓이면 자동으로 가려져요.', [
    { text: '취소', style: 'cancel' },
    { text: '신고', style: 'destructive', onPress: async () => { try { const r = await cmReport(pid, cid); Alert.alert(r.had ? '이미 신고한 ' + (cid ? '댓글' : '글') + '이에요.' : r.hidden ? '신고했어요. 신고가 쌓여 가려졌어요.' : '신고했어요.'); load(); } catch (e: any) { Alert.alert(e.message); } } },
  ]);
  const blockNick = (nick: string) => Alert.alert('이 작성자 숨기기', "'" + nick + "' 님이 쓴 글과 댓글을 이 기기에서 숨길까요? 설정에서 다시 풀 수 있어요.", [
    { text: '취소', style: 'cancel' }, { text: '숨기기', style: 'destructive', onPress: () => { block(nick); haptic(); } },
  ]);
  const more = () => {
    if (!post) return;
    const opts = ['이 작성자 숨기기(차단)', '신고하기', '수정하기', '삭제하기', '취소'];
    ActionSheetIOS.showActionSheetWithOptions({ options: opts, destructiveButtonIndex: 3, cancelButtonIndex: 4, title: '글 관리' }, i => {
      if (i === 0) blockNick(post.n);
      if (i === 1) report();
      if (i === 2) askPassword('글 수정', async pw => { try { const { cmCheck } = await import('@/lib/cm'); await cmCheck(pid, pw); router.push({ pathname: '/write', params: { id: pid, pw } }); } catch (e: any) { Alert.alert(e.message); } });
      if (i === 3) askPassword('글 삭제', pw => Alert.alert('정말 삭제할까요?', '', [{ text: '취소', style: 'cancel' }, { text: '삭제', style: 'destructive', onPress: async () => { try { await cmDelete(pid, pw); router.back(); } catch (e: any) { Alert.alert(e.message); } } }]));
    });
  };
  const commentMore = (cid: string, nick?: string) => {
    const opts = nick ? ['이 작성자 숨기기(차단)', '신고하기', '삭제하기', '취소'] : ['신고하기', '삭제하기', '취소'];
    ActionSheetIOS.showActionSheetWithOptions({ options: opts, cancelButtonIndex: opts.length - 1, destructiveButtonIndex: opts.indexOf('삭제하기') }, i => {
      const o = opts[i];
      if (o === '이 작성자 숨기기(차단)' && nick) blockNick(nick);
      if (o === '신고하기') report(cid);
      if (o === '삭제하기') askPassword('댓글 삭제', async pw => { try { await cmCommentDelete(pid, cid, pw); load(); } catch (e: any) { Alert.alert(e.message); } });
    });
  };
  const like = async () => {
    try { const r = await cmLike(pid); haptic(); setLiked(true); AsyncStorage.setItem('mm.liked.' + pid, '1').catch(() => {}); if (r.had) Alert.alert('이미 추천한 글이에요.'); setPost(p => (p ? { ...p, l: r.l ?? p.l } : p)); }
    catch (e: any) { Alert.alert(e.message); }
  };
  const sendCmt = async () => {
    setSending(true);
    try { await cmComment({ id: pid, n: cn.trim(), x: cx.trim(), pw: cpw }); setCx(''); AsyncStorage.setItem('mm.nick', cn.trim()).catch(() => {}); await load(); }
    catch (e: any) { Alert.alert('댓글을 달지 못했어요', e.message); }
    setSending(false);
  };

  if (err) return <Empty text={err} />;
  if (!post) return <Loading />;
  const code = boardCode(post.b);
  const authorBlocked = blocked.includes(post.n);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: boardLabel(post.b, post.c, post.sn), headerRight: () => <Pressable onPress={more} hitSlop={10}><Ionicons name="ellipsis-horizontal" size={22} color={C.text} /></Pressable> }} />
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={st.head}>
          <Pressable disabled={!code} onPress={() => code && router.push({ pathname: '/stock/[code]', params: { code, name: post.sn } })}>
            <Text style={st.cat}>{boardLabel(post.b, post.c, post.sn) + (code ? ' ›' : '')}</Text>
          </Pressable>
          <Text style={st.title}>{post.t}</Text>
          <View style={st.metaRow}>
            <Text style={st.meta}>{post.n}</Text>
            <Text style={st.meta}>{' · ' + ymd(post.ts) + ' ' + hm(post.ts) + (post.e ? ' (수정됨)' : '')}</Text>
            <Text style={[st.meta, num]}>{' · 조회 ' + (post.v || 0)}</Text>
          </View>
        </View>
        {authorBlocked ? <Empty text="차단한 작성자의 글이에요." /> : <Text style={st.body} selectable>{post.x}</Text>}

        <View style={st.actions}>
          <Pressable onPress={like} style={[st.like, liked && { borderColor: C.blue, backgroundColor: C.blueSoft }]}>
            <Ionicons name={liked ? 'thumbs-up' : 'thumbs-up-outline'} size={17} color={liked ? C.blue : C.sub} />
            <Text style={[num, { fontWeight: '700', color: liked ? C.blue : C.sub }]}>{'추천 ' + (post.l || 0)}</Text>
          </Pressable>
          <Pressable onPress={() => report()} hitSlop={6}><Text style={st.sub}>신고</Text></Pressable>
          <Pressable onPress={() => blockNick(post.n)} hitSlop={6}><Text style={st.sub}>이 작성자 숨기기</Text></Pressable>
        </View>

        <View style={st.cmHead}><Text style={st.cmTitle}>{'댓글 ' + post.cm.filter(c => !c.hd).length}</Text></View>
        {post.cm.length === 0 ? <Text style={st.noCm}>아직 댓글이 없어요.</Text> : post.cm.map(c => {
          if (c.hd) return <View key={c.id} style={st.cm}><Text style={st.hidden}>신고가 쌓여 가려진 댓글이에요.</Text></View>;
          if (c.n && blocked.includes(c.n)) return <View key={c.id} style={st.cm}><Text style={st.hidden}>차단한 작성자의 댓글이에요.</Text></View>;
          return (
            <View key={c.id} style={st.cm}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={st.cmN}>{c.n}<Text style={st.cmT}>{'  ' + ago(c.ts)}</Text></Text>
                <Pressable onPress={() => commentMore(c.id, c.n)} hitSlop={10}><Ionicons name="ellipsis-horizontal" size={17} color={C.faint} /></Pressable>
              </View>
              <Text style={st.cmX} selectable>{c.x}</Text>
            </View>
          );
        })}

        <View style={st.form}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={cn} onChangeText={setCn} placeholder="닉네임" placeholderTextColor={C.faint} style={[st.in, { flex: 1 }]} maxLength={12} />
            <TextInput value={cpw} onChangeText={setCpw} placeholder="비밀번호" placeholderTextColor={C.faint} style={[st.in, { flex: 1 }]} secureTextEntry maxLength={32} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'flex-end' }}>
            <TextInput value={cx} onChangeText={setCx} placeholder="댓글을 남겨 주세요 (2~500자)" placeholderTextColor={C.faint} style={[st.in, { flex: 1, minHeight: 44, maxHeight: 120 }]} multiline maxLength={500} />
            <Button title="등록" small onPress={sendCmt} disabled={sending || !cx.trim()} />
          </View>
          <Text style={st.rule}>비밀번호는 댓글을 지울 때 필요해요. 욕설·광고 댓글은 등록되지 않고, 신고 3번이면 자동으로 가려져요.</Text>
        </View>

        <View style={{ marginTop: 8 }}>
          {nav.prev ? <Pressable onPress={() => router.replace({ pathname: '/post/[id]', params: { id: nav.prev!.id } })} style={st.nav}><Text style={st.navK}>이전글</Text><Text style={st.navT} numberOfLines={1}>{nav.prev.t}</Text></Pressable> : null}
          {nav.next ? <Pressable onPress={() => router.replace({ pathname: '/post/[id]', params: { id: nav.next!.id } })} style={st.nav}><Text style={st.navK}>다음글</Text><Text style={st.navT} numberOfLines={1}>{nav.next.t}</Text></Pressable> : null}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  cat: { fontSize: 13, fontWeight: '700', color: C.blue },
  title: { fontSize: 20, fontWeight: '800', color: C.text, marginTop: 6, lineHeight: 27, letterSpacing: -0.3 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  meta: { fontSize: 12.5, color: C.muted },
  body: { paddingHorizontal: 20, paddingVertical: 20, fontSize: 15.5, lineHeight: 24, color: C.text, minHeight: 120 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, paddingBottom: 18 },
  like: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.line, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  sub: { fontSize: 13, color: C.muted, fontWeight: '600' },
  cmHead: { paddingHorizontal: 20, paddingVertical: 10, backgroundColor: C.bg2 },
  cmTitle: { fontSize: 14, fontWeight: '700', color: C.text },
  noCm: { paddingHorizontal: 20, paddingVertical: 18, color: C.muted, fontSize: 13.5 },
  cm: { paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  cmN: { fontSize: 13.5, fontWeight: '700', color: C.text },
  cmT: { fontSize: 12, fontWeight: '400', color: C.faint },
  cmX: { fontSize: 14.5, color: C.text, marginTop: 5, lineHeight: 21 },
  hidden: { fontSize: 13.5, color: C.faint, fontStyle: 'italic' },
  form: { padding: 20 },
  in: { backgroundColor: C.bg2, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14.5, color: C.text },
  rule: { fontSize: 11.5, color: C.faint, marginTop: 8, lineHeight: 16 },
  nav: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line, gap: 12 },
  navK: { fontSize: 13, color: C.muted, width: 44 },
  navT: { flex: 1, fontSize: 14, color: C.text },
});
