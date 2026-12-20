export const isKR = (c: string) => /^[0-9][0-9A-Z]{5}$/.test(c);

export function n(v: number | null | undefined, d = 0) {
  if (v == null || !isFinite(v)) return '—';
  return v.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
}
export function won(v: number | null | undefined) { return v == null || !isFinite(v) ? '—' : n(Math.round(v)) + '원'; }
export function usd(v: number | null | undefined) {
  if (v == null || !isFinite(v)) return '—';
  return '$' + n(v, v >= 1 ? 2 : 4);
}
export function pct(v: number | null | undefined, ratio = true) {
  if (v == null || !isFinite(v)) return '—';
  const p = ratio ? v * 100 : v;
  return (p > 0 ? '+' : '') + p.toFixed(2) + '%';
}
export function signed(v: number | null | undefined, fmt: (x: number) => string) {
  if (v == null || !isFinite(v)) return '';
  return (v > 0 ? '+' : v < 0 ? '-' : '') + fmt(Math.abs(v));
}
const p2 = (x: number) => String(x).padStart(2, '0');
export function kstDate(ms: number) { return new Date(ms + 9 * 36e5); }
export function hm(ms: number) { const d = kstDate(ms); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); }
export function hms(ms: number) { const d = kstDate(ms); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()); }
export function md(ms: number) { const d = kstDate(ms); return (d.getUTCMonth() + 1) + '.' + p2(d.getUTCDate()); }
export function ymd(ms: number) { const d = kstDate(ms); return d.getUTCFullYear() + '.' + p2(d.getUTCMonth() + 1) + '.' + p2(d.getUTCDate()); }
export function ago(ms: number) {
  const s = (Date.now() - ms) / 1000;
  if (s < 60) return '방금';
  if (s < 3600) return Math.floor(s / 60) + '분 전';
  const now = kstDate(Date.now()), t = kstDate(ms);
  if (now.toISOString().slice(0, 10) === t.toISOString().slice(0, 10)) return hm(ms);
  if (now.getUTCFullYear() === t.getUTCFullYear()) return md(ms);
  return ymd(ms);
}
export function bigUsd(v: number | null | undefined) {
  if (!v) return '—';
  if (v >= 1e9) return '$' + n(v / 1e9, 2) + 'B';
  if (v >= 1e6) return '$' + n(v / 1e6, 1) + 'M';
  return '$' + n(v / 1e3, 0) + 'K';
}
export function bigWon(v: number | null | undefined) {
  if (!v) return '—';
  if (v >= 1e12) return n(v / 1e12, 1) + '조';
  if (v >= 1e8) return n(v / 1e8, 0) + '억';
  return n(v / 1e4, 0) + '만';
}
