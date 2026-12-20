import React, { useState } from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { C, num } from '@/lib/theme';

export function LineChart({ values, height = 200, color }: { values: number[]; height?: number; color: string }) {
  const [w, setW] = useState(0);
  if (values.length < 2) return <View style={{ height, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.muted }}>차트를 그릴 데이터가 부족해요.</Text></View>;
  const lo = Math.min(...values), hi = Math.max(...values), k = hi - lo || 1;
  const pad = 8;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, pad + (1 - (v - lo) / k) * (height - pad * 2)]);
  const d = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
  const first = values[0];
  const y0 = pad + (1 - (first - lo) / k) * (height - pad * 2);
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <Line x1={0} x2={w} y1={y0} y2={y0} stroke={C.line} strokeDasharray="3,4" strokeWidth={1} />
          <Path d={d + 'L' + w + ',' + height + 'L0,' + height + 'Z'} fill={color} opacity={0.07} />
          <Path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      ) : null}
      <Text style={[num, { position: 'absolute', right: 0, top: 0, fontSize: 10.5, color: C.faint }]}>{hi.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}</Text>
      <Text style={[num, { position: 'absolute', right: 0, bottom: 0, fontSize: 10.5, color: C.faint }]}>{lo.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}</Text>
    </View>
  );
}

export function Spark({ values, w = 64, h = 28, color }: { values: number[]; w?: number; h?: number; color: string }) {
  if (!values || values.length < 3) return <View style={{ width: w, height: h }} />;
  const lo = Math.min(...values), hi = Math.max(...values), k = hi - lo || 1;
  const d = 'M' + values.map((v, i) => ((i / (values.length - 1)) * w).toFixed(1) + ',' + (2 + (1 - (v - lo) / k) * (h - 4)).toFixed(1)).join('L');
  return <Svg width={w} height={h}><Path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" /></Svg>;
}
