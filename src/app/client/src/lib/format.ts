// Analytics values can arrive as strings; coerce at the boundary.
export function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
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
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e3) return `$${Math.round(n / 1e3).toLocaleString('en-US')}K`;
  return `$${Math.round(n).toLocaleString('en-US')}`;
}
export function bandClass(band: string | null | undefined): string {
  if (band === 'High') return 'bg-red-100 text-red-800 border-red-200';
  if (band === 'Medium') return 'bg-amber-100 text-amber-800 border-amber-200';
  if (band === 'Low') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  return 'bg-muted text-muted-foreground border-border';
}
