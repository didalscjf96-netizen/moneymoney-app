import React from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Application from 'expo-application';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { SITE } from '@/lib/api';
import { useStore } from '@/lib/store';

function Item({ label, value, onPress, last }: { label: string; value?: string; onPress?: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [st.item, !last && st.line, pressed && onPress && { backgroundColor: C.bg2 }]}>
      <Text style={st.label}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {value ? <Text style={st.value}>{value}</Text> : null}
        {onPress ? <Ionicons name="chevron-forward" size={17} color={C.faint} /> : null}
      </View>
    </Pressable>
  );
}

export default function Settings() {
  const { blocked } = useStore();
  const open = (u: string) => WebBrowser.openBrowserAsync(u).catch(() => {});
  return (
    <ScrollView style={{ backgroundColor: C.bg }}>
      <View style={st.hero}>
        <View style={st.logo}><Text style={st.logoT}>₩</Text></View>
        <View><Text style={st.appName}>머니머니</Text><Text style={st.appSub}>주식·코인 24시간 시세, 예금·카드, 커뮤니티</Text></View>
      </View>

      <Text style={st.sec}>안내</Text>
      <Item label="개인정보처리방침" onPress={() => open(SITE + '/privacy')} />
      <Item label="이용약관" onPress={() => open(SITE + '/terms')} />
      <Item label="문의하기" value="kkomabot@naver.com" onPress={() => Linking.openURL('mailto:kkomabot@naver.com?subject=' + encodeURIComponent('머니머니 앱 문의')).catch(() => {})} />
      <Item label="차단한 작성자" value={blocked.length ? blocked.length + '명' : '없음'} onPress={() => router.push('/blocked')} last />

      <Text style={st.sec}>면책 고지</Text>
      <View style={st.disc}>
        <Text style={st.discT}>머니머니가 보여 주는 시세·금리·카드 혜택·계산 결과는 참고용 정보이며 투자 권유나 금융상품 가입 권유가 아니에요. 해외 무기한 선물 가격은 거래소 정식 시세가 아닌 추정치이고, 실제 가격과 다를 수 있어요. 투자와 금융상품 결정의 책임은 이용자 본인에게 있어요.</Text>
      </View>

      <Text style={st.sec}>커뮤니티</Text>
      <View style={st.disc}>
        <Text style={st.discT}>커뮤니티는 닉네임과 비밀번호로 익명으로 이용해요. 욕설·비방·음란물·광고·스팸은 금지이며, 신고가 3번 쌓인 글과 댓글은 자동으로 가려져요. 불쾌한 작성자는 글·댓글의 '이 작성자 숨기기'로 차단할 수 있어요. 문제가 되는 글은 kkomabot@naver.com 으로 알려 주시면 확인 후 조치해요.</Text>
      </View>

      <Text style={st.sec}>정보</Text>
      <Item label="버전" value={(Application.nativeApplicationVersion || '1.0.0') + (Application.nativeBuildVersion ? ' (' + Application.nativeBuildVersion + ')' : '')} />
      <Item label="웹사이트" value="moneymoney-kr.vercel.app" onPress={() => open(SITE)} last />
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 18 },
  logo: { width: 52, height: 52, borderRadius: 14, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  logoT: { color: '#fff', fontSize: 28, fontWeight: '800' },
  appName: { fontSize: 19, fontWeight: '800', color: C.text },
  appSub: { fontSize: 12.5, color: C.muted, marginTop: 3 },
  sec: { fontSize: 13, color: C.muted, fontWeight: '700', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 6, backgroundColor: C.bg },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  label: { fontSize: 15.5, color: C.text, fontWeight: '500' },
  value: { fontSize: 14, color: C.muted },
  disc: { marginHorizontal: 20, backgroundColor: C.bg2, borderRadius: 14, padding: 14 },
  discT: { fontSize: 13, color: C.sub, lineHeight: 20 },
});
