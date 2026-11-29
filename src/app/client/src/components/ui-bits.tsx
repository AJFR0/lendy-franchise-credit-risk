import type { ReactNode } from 'react';
import { Alert, AlertDescription, Card, CardContent, Skeleton } from '@databricks/appkit-ui/react';
import { bandTone, toneBar, toneChip, type Tone } from '../lib/format';

export function Chip({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${toneChip[tone]}`}>
      {children}
    </span>
  );
}

export function Band({ value }: { value: string | null | undefined }) {
  return <Chip tone={bandTone(value)}>{value ?? 'n/a'}</Chip>;
}

const STATUS: Record<string, { label: string; tone: Tone }> = {
  AUTO_ACCEPTED: { label: 'Accepted · readers agree', tone: 'good' },
  ACCEPTED_AFTER_RECHECK: { label: 'Accepted · second reading', tone: 'good' },
  NEEDS_REVIEW: { label: 'Needs review', tone: 'warn' },
  HELD_BACK: { label: 'Held back', tone: 'bad' },
  PENDING_REVIEW: { label: 'Pending review', tone: 'neutral' },
  APPROVED_TO_FUND: { label: 'Approved to fund', tone: 'good' },
  DECLINED: { label: 'Declined', tone: 'bad' },
  RESTRUCTURE: { label: 'Restructure', tone: 'warn' },
};
export function statusLabel(value: string | null | undefined): string {
  return (value && STATUS[value]?.label) || value || 'n/a';
}
export function Status({ value }: { value: string | null | undefined }) {
  const s = (value && STATUS[value]) || { label: value ?? 'n/a', tone: 'neutral' as Tone };
  return <Chip tone={s.tone}>{s.label}</Chip>;
}

/** Inline bar for comparing rates in a table. `max` sets the common scale for the column. */
export function Meter({ value, max, tone = 'neutral', label }: { value: number | null; max: number; tone?: Tone; label: string }) {
  const pct = value === null || max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 min-w-16 flex-1 rounded-full bg-muted" role="img" aria-label={label}>
        <div className={`h-2 rounded-full ${toneBar[tone]}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-14 text-right text-sm font-medium tabular-nums">{label}</span>
    </div>
  );
}

export function Kpi({ label, value, hint, tone, loading }: { label: string; value: string; hint?: ReactNode; tone?: Tone; loading?: boolean }) {
  return (
    <Card className="relative overflow-hidden">
      {tone && <div className={`absolute inset-y-0 left-0 w-1 ${toneBar[tone]}`} />}
      <CardContent className="pt-5">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        {loading ? <Skeleton className="mt-2 h-9 w-28" /> : <div className="mt-1 text-3xl font-semibold tracking-tight text-foreground">{value}</div>}
        {hint && !loading && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}

export function PageHeader({ title, lead, right }: { title: string; lead: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-4xl">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h2>
        <p className="mt-1 text-base text-muted-foreground">{lead}</p>
      </div>
      {right}
    </div>
  );
}

export function Source({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs text-muted-foreground">Source: {children}</p>;
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertDescription>Could not load this: {message}</AlertDescription>
    </Alert>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <div className="py-8 text-center text-sm text-muted-foreground">{children}</div>;
}

export function Th({ children, right }: { children?: ReactNode; right?: boolean }) {
  return (
    <th className={`py-2 pr-3 text-xs font-medium uppercase tracking-wide text-muted-foreground ${right ? 'text-right' : 'text-left'}`}>
      {children}
    </th>
  );
}
