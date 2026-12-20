import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, num } from '@/lib/theme';
import { cmList, TABS, boardLabel, boardCode, type CmItem } from '@/lib/cm';
import { useStore } from '@/lib/store';
import { ago } from '@/lib/format';
import { Chips, SearchBox, Empty, Loading, haptic } from '@/components/ui';

export default function Community() {
  const params = useLocalSearchParams<{ board?: string; sn?: string }>();
  const board = params.board ? String(params.board).toUpperCase() : '';
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<CmItem[] | null>(null);
  const [notice, setNotice] = useState<{ id: string; t: string } | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [err, setErr] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const { blocked } = useStore();

  const load = useCallback(async (p = 1, append = false) => {
    try {
      const d = await cmList(tab, p, q.trim(), 30, board ? 's_' + board : undefined);
      setItems(prev => (append && prev ? [...prev, ...d.items] : d.items));
      setNotice(d.notice); setPage(d.page); setPages(d.pages); setTotal(d.total); setErr('');
    } catch (e: any) { setErr('글을 불러오지 못했어요.'); setItems(prev => prev || []); }
  }, [tab, q, board]);

  useFocusEffect(useCallback(() => { load(1); }, [load]));
  useEffect(() => { const t = setTimeout(() => load(1), 300); return () => clearTimeout(t); }, [q]);

  const visible = (items || []).filter(p => !blocked.includes(p.n));
  const hiddenCount = (items || []).length - visible.length;
  const onRefresh = async () => { setRefreshing(true); await load(1); setRefreshing(false); };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList
        data={visible}
        keyExtractor={p => p.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardDismissMode="on-drag"
        onEndReached={() => { if (page < pages) load(page + 1, true); }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View>
            {board ? (
              <View style={st.boardHead}>
                <Pressable onPress={() => router.setParams({ board: '', sn: '' })} hitSlop={8}><Text style={{ color: C.blue, fontWeight: '600' }}>‹ 전체 글</Text></Pressable>
                <Text style={st.boardT}>{(params.sn || board) + ' 토론방'}</Text>
                <Pressable onPress={() => router.push({ pathname: '/stock/[code]', params: { code: board } })}><Text style={{ color: C.sub, fontSize: 13 }}>종목 시세 ›</Text></Pressable>
              </View>
            ) : (
              <Chips items={TABS} value={tab} onChange={setTab} />
            )}
            <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
              <SearchBox value={q} onChange={setQ} placeholder="제목 검색" />
            </View>
            {notice ? (
              <Pressable onPress={() => router.push({ pathname: '/post/[id]', params: { id: notice.id } })} style={st.notice}>
                <Text style={st.noticeB}>공지</Text><Text style={st.noticeT} numberOfLines={1}>{notice.t}</Text>
              </Pressable>
            ) : null}
            <View style={st.colHead}>
              <Text style={[st.colT, { flex: 1 }]}>{'글 ' + total + '개'}</Text>
              <Text style={st.colT}>조회 · 추천</Text>
            </View>
          </View>
        }
        ListEmptyComponent={items == null ? <Loading /> : err ? <Empty text={err} sub="아래로 당겨 다시 시도해 주세요." /> : <Empty text={q ? '검색 결과가 없어요.' : '아직 글이 없어요.'} sub="첫 글을 남겨 보세요. 닉네임과 비밀번호만으로 익명으로 쓸 수 있어요." />}
        renderItem={({ item: p }) => {
          const code = boardCode(p.b);
          return (
            <Pressable onPress={() => { haptic(); router.push({ pathname: '/post/[id]', params: { id: p.id } }); }} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.bg2 }]}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[st.cat, code ? { color: '#6B4EFF' } : null]} numberOfLines={1}>{boardLabel(p.b, p.c, p.sn)}</Text>
                  <Text style={st.title} numberOfLines={1}>{p.t}</Text>
                  {p.nc ? <Text style={st.nc}>{'[' + p.nc + ']'}</Text> : null}
                  {Date.now() - p.ts < 86400000 ? <Text style={st.newB}>N</Text> : null}
                </View>
                <Text style={st.meta}>{p.n + ' · ' + ago(p.ts)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[st.cnt, num]}>{'조회 ' + (p.v || 0)}</Text>
                <Text style={[st.cnt, num]}>{'추천 ' + (p.l || 0)}</Text>
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={
          <View>
            {hiddenCount > 0 ? <Text style={st.hidden}>{'차단한 작성자의 글 ' + hiddenCount + '개를 숨겼어요.'}</Text> : null}
            <View style={st.rules}>
              <Text style={st.rulesT}>커뮤니티 운영 안내</Text>
              <Text style={st.rulesP}>욕설·비방, 음란물, 광고·스팸, 개인정보 노출 글은 올릴 수 없고 자동으로 걸러져요. 신고가 3번 쌓인 글·댓글은 자동으로 가려져요. 불쾌한 작성자는 '이 작성자 숨기기'로 차단할 수 있어요. 문제가 있으면 kkomabot@naver.com 으로 알려 주세요.</Text>
            </View>
          </View>
        }
      />
      <Pressable onPress={() => { haptic(); router.push(board ? { pathname: '/write', params: { b: 's:' + board, sn: params.sn || '' } } : '/write'); }} style={({ pressed }) => [st.fab, pressed && { opacity: 0.85 }]}>
        <Ionicons name="create-outline" size={20} color="#fff" /><Text style={st.fabT}>글쓰기</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  boardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  boardT: { fontSize: 16, fontWeight: '800', color: C.text },
  notice: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, backgroundColor: C.bg2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 6, gap: 8 },
  noticeB: { fontSize: 11.5, fontWeight: '800', color: C.blue },
  noticeT: { flex: 1, fontSize: 14, fontWeight: '600', color: C.text },
  colHead: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line, backgroundColor: '#FAFBFC' },
  colT: { fontSize: 12, color: C.muted, fontWeight: '600' },
  row: { paddingHorizontal: 20, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2, flexDirection: 'row', alignItems: 'center' },
  cat: { fontSize: 12, fontWeight: '700', color: C.blue, marginRight: 6, maxWidth: 110 },
  title: { fontSize: 15, color: C.text, flexShrink: 1 },
  nc: { fontSize: 13, color: C.blue, fontWeight: '700', marginLeft: 4 },
  newB: { fontSize: 10.5, color: C.up, fontWeight: '800', marginLeft: 4 },
  meta: { fontSize: 12, color: C.muted, marginTop: 4 },
  cnt: { fontSize: 11.5, color: C.faint, marginTop: 1 },
  hidden: { textAlign: 'center', color: C.muted, fontSize: 12.5, paddingVertical: 10 },
  rules: { margin: 20, marginBottom: 90, backgroundColor: C.bg2, borderRadius: 14, padding: 14 },
  rulesT: { fontSize: 13, fontWeight: '700', color: C.sub, marginBottom: 4 },
  rulesP: { fontSize: 12, color: C.muted, lineHeight: 18 },
  fab: { position: 'absolute', right: 18, bottom: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.blue, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 12, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  fabT: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
