import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/lib/theme';
import { useStore } from '@/lib/store';
import { Empty } from '@/components/ui';

export default function Blocked() {
  const { blocked, unblock } = useStore();
  return (
    <FlatList
      style={{ backgroundColor: C.bg }}
      data={blocked}
      keyExtractor={x => x}
      ListHeaderComponent={blocked.length ? <Text style={st.h}>차단한 작성자의 글과 댓글은 이 기기에서만 숨겨져요.</Text> : undefined}
      ListEmptyComponent={<Empty text="차단한 작성자가 없어요." sub="글이나 댓글에서 '이 작성자 숨기기'를 누르면 여기에 모여요." />}
      renderItem={({ item }) => (
        <View style={st.row}>
          <Text style={st.n}>{item}</Text>
          <Pressable onPress={() => unblock(item)} hitSlop={8} style={st.b}><Text style={st.bt}>차단 풀기</Text></Pressable>
        </View>
      )}
    />
  );
}
const st = StyleSheet.create({
  h: { fontSize: 12.5, color: C.muted, paddingHorizontal: 20, paddingVertical: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line2 },
  n: { fontSize: 15.5, color: C.text, fontWeight: '600' },
  b: { backgroundColor: C.bg2, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 6 },
  bt: { fontSize: 13, color: C.sub, fontWeight: '600' },
});
