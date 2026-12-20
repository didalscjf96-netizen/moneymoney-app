import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { C, num } from '@/lib/theme';
import { pct } from '@/lib/format';

export function haptic(kind: 'light' | 'select' = 'light') {
  try { if (kind === 'select') Haptics.selectionAsync(); else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
}

export function Section({ title, right, sub, children, style }: { title: string; right?: React.ReactNode; sub?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.sec, style]}>
      <View style={s.secHead}>
        <View style={{ flex: 1 }}>
          <Text style={s.secTitle}>{title}</Text>
          {sub ? <Text style={s.secSub}>{sub}</Text> : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Pct({ v, ratio = true, style, size = 14 }: { v: number | null | undefined; ratio?: boolean; style?: StyleProp<TextStyle>; size?: number }) {
  const col = v == null || !isFinite(v) || v === 0 ? C.sub : v > 0 ? C.up : C.down;
  return <Text style={[num, { color: col, fontSize: size, fontWeight: '600' }, style]}>{pct(v, ratio)}</Text>;
}

export function Badge({ text, tone = 'gray' }: { text: string; tone?: 'gray' | 'blue' | 'red' }) {
  const bg = tone === 'blue' ? C.blueSoft : tone === 'red' ? C.upSoft : C.bg2;
  const fg = tone === 'blue' ? C.blue : tone === 'red' ? C.up : C.sub;
  return <View style={{ backgroundColor: bg, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, alignSelf: 'flex-start' }}><Text style={{ color: fg, fontSize: 11, fontWeight: '700' }}>{text}</Text></View>;
}

export function Chips<T extends string>({ items, value, onChange, scroll = true }: { items: { k: T; label: string }[]; value: T; onChange: (k: T) => void; scroll?: boolean }) {
  const body = items.map(it => {
    const on = it.k === value;
    return (
      <Pressable key={it.k} onPress={() => { haptic('select'); onChange(it.k); }} style={[s.chip, on && s.chipOn]}>
        <Text style={[s.chipT, on && s.chipTOn]}>{it.label}</Text>
      </Pressable>
    );
  });
  if (!scroll) return <View style={[s.chips, { flexWrap: 'wrap' }]}>{body}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} style={{ flexGrow: 0 }}>{body}</ScrollView>;
}

export function Segment<T extends string>({ items, value, onChange }: { items: { k: T; label: string }[]; value: T; onChange: (k: T) => void }) {
  return (
    <View style={s.seg}>
      {items.map(it => {
        const on = it.k === value;
        return (
          <Pressable key={it.k} onPress={() => { haptic('select'); onChange(it.k); }} style={[s.segB, on && s.segOn]}>
            <Text style={[s.segT, on && s.segTOn]}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({ title, onPress, kind = 'primary', disabled, style, small }: { title: string; onPress: () => void; kind?: 'primary' | 'gray' | 'danger' | 'line'; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean }) {
  const bg = kind === 'primary' ? C.blue : kind === 'danger' ? C.upSoft : kind === 'line' ? C.bg : C.bg2;
  const fg = kind === 'primary' ? '#fff' : kind === 'danger' ? C.up : C.text;
  return (
    <Pressable disabled={disabled} onPress={() => { haptic(); onPress(); }} style={({ pressed }) => [{ backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1, borderRadius: 12, paddingVertical: small ? 8 : 14, paddingHorizontal: small ? 12 : 16, alignItems: 'center', borderWidth: kind === 'line' ? 1 : 0, borderColor: C.line }, style]}>
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 13 : 16 }}>{title}</Text>
    </Pressable>
  );
}

export function SearchBox({ value, onChange, placeholder, autoFocus, onSubmit }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean; onSubmit?: () => void }) {
  return (
    <View style={s.search}>
      <Ionicons name="search" size={18} color={C.muted} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.faint} style={s.searchI} autoFocus={autoFocus} autoCorrect={false} autoCapitalize="none" returnKeyType="search" onSubmitEditing={onSubmit} clearButtonMode="while-editing" />
      {value ? <Pressable onPress={() => onChange('')} hitSlop={8}><Ionicons name="close-circle" size={18} color={C.faint} /></Pressable> : null}
    </View>
  );
}

export function Empty({ text, sub, action }: { text: string; sub?: string; action?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 }}>
      <Text style={{ color: C.sub, fontSize: 15, fontWeight: '600', textAlign: 'center' }}>{text}</Text>
      {sub ? <Text style={{ color: C.muted, fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 19 }}>{sub}</Text> : null}
      {action ? <View style={{ marginTop: 14 }}>{action}</View> : null}
    </View>
  );
}
export function Loading() { return <View style={{ paddingVertical: 30, alignItems: 'center' }}><ActivityIndicator color={C.muted} /></View>; }
export function Divider() { return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line }} />; }
export function Gap({ h = 10 }: { h?: number }) { return <View style={{ height: h, backgroundColor: C.bg2 }} />; }

export function Row({ label, value, valueColor, bold }: { label: string; value: string; valueColor?: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9 }}>
      <Text style={{ color: C.sub, fontSize: 14 }}>{label}</Text>
      <Text style={[num, { color: valueColor || C.text, fontSize: 15, fontWeight: bold ? '700' : '500' }]}>{value}</Text>
    </View>
  );
}

export function SettingsButton() {
  return (
    <Pressable onPress={() => { haptic(); router.push('/settings'); }} hitSlop={10} style={{ paddingHorizontal: 4 }}>
      <Ionicons name="settings-outline" size={23} color={C.text} />
    </Pressable>
  );
}

export function Field({ label, ...p }: { label?: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={{ color: C.sub, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>{label}</Text> : null}
      <TextInput placeholderTextColor={C.faint} {...p} style={[s.input, num, p.style]} />
    </View>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return <Text style={{ color: C.muted, fontSize: 12, lineHeight: 18, paddingHorizontal: 20, paddingVertical: 12 }}>{children}</Text>;
}

const s = StyleSheet.create({
  sec: { backgroundColor: C.bg, paddingTop: 20, paddingBottom: 6 },
  secHead: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20, marginBottom: 8 },
  secTitle: { fontSize: 19, fontWeight: '800', color: C.text, letterSpacing: -0.4 },
  secSub: { fontSize: 12.5, color: C.muted, marginTop: 3 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 18, backgroundColor: C.bg2, marginRight: 6 },
  chipOn: { backgroundColor: C.text },
  chipT: { fontSize: 13.5, fontWeight: '600', color: C.sub },
  chipTOn: { color: '#fff' },
  chips: { paddingHorizontal: 20, paddingVertical: 8 },
  seg: { flexDirection: 'row', backgroundColor: C.bg2, borderRadius: 11, padding: 3 },
  segB: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  segOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  segT: { fontSize: 14, fontWeight: '600', color: C.muted },
  segTOn: { color: C.text, fontWeight: '700' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg2, borderRadius: 12, paddingHorizontal: 12, height: 44, gap: 8 },
  searchI: { flex: 1, fontSize: 15.5, color: C.text, paddingVertical: 0 },
  input: { backgroundColor: C.bg2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15.5, color: C.text },
});
