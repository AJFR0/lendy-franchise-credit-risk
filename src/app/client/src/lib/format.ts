// Analytics values can arrive as strings; coerce at the boundary.
export function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}
/** Analytics booleans arrive as the strings "true" / "false", and "false" is truthy: never test them directly. */
export function toBool(v: unknown): boolean {
  return v === true || v === 'true' || v === 1 || v === '1';
}
export function fmtInt(v: unknown): string {
  const n = toNum(v);
  return n === null ? '–' : Math.round(n).toLocaleString('en-US');
}
export function fmtPct(v: unknown, digits = 1): string {
  const n = toNum(v);
  return n === null ? '–' : `${n.toFixed(digits)}%`;
}
export function fmtUsd(v: unknown): string {
  const n = toNum(v);
  if (n === null) return '–';
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e3) return `$${Math.round(n / 1e3).toLocaleString('en-US')}K`;
  return `$${Math.round(n).toLocaleString('en-US')}`;
}
/** Millions of dollars (already divided) to a short label. */
export function fmtMusd(v: unknown): string {
  const n = toNum(v);
  if (n === null) return '–';
  return n >= 1000 ? `$${(n / 1000).toFixed(2)}B` : `$${n.toFixed(n >= 100 ? 0 : 1)}M`;
}
export function fmtWhen(v: unknown): string {
  if (!v) return '–';
  const d = new Date(String(v).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(v).slice(0, 16);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export type Tone = 'bad' | 'warn' | 'good' | 'neutral';
export function bandTone(band: string | null | undefined): Tone {
  if (band === 'High') return 'bad';
  if (band === 'Medium') return 'warn';
  if (band === 'Low') return 'good';
  return 'neutral';
}
export const toneChip: Record<Tone, string> = {
  bad: 'bg-destructive/10 text-destructive border-destructive/30',
  warn: 'bg-warning/20 text-warning-foreground border-warning/60',
  good: 'bg-success/10 text-success border-success/30',
  neutral: 'bg-muted text-muted-foreground border-border',
};
export const toneBar: Record<Tone, string> = {
  bad: 'bg-destructive',
  warn: 'bg-warning',
  good: 'bg-success',
  neutral: 'bg-muted-foreground/40',
};
