import type { ReactNode } from 'react';
import { Card, CardContent, Skeleton } from '@databricks/appkit-ui/react';
import { bandClass } from '../lib/format';

export function Band({ value }: { value: string | null | undefined }) {
  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${bandClass(value)}`}>{value ?? 'n/a'}</span>
  );
}

export function Kpi({ label, value, hint, loading }: { label: string; value: string; hint?: string; loading?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        {loading ? <Skeleton className="h-9 w-24 mt-2" /> : <div className="text-3xl font-semibold text-foreground mt-1">{value}</div>}
        {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
      </CardContent>
    </Card>
  );
}

export function Source({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground mt-2">Source: {children}</p>;
}

export function ErrorNote({ message }: { message: string }) {
  return <div className="text-destructive bg-destructive/10 p-3 rounded-md text-sm">Could not load: {message}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="text-sm text-muted-foreground py-6 text-center">{children}</div>;
}
