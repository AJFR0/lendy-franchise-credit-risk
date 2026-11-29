import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Skeleton, Textarea, useAnalyticsQuery } from '@databricks/appkit-ui/react';
import { CheckCircle2, FileText, History, RotateCcw } from 'lucide-react';
import { Band, Chip, EmptyNote, ErrorNote, Meter, PageHeader, Source, Status, Th, statusLabel } from '../../components/ui-bits';
import { bandTone, fmtInt, fmtPct, fmtUsd, fmtWhen, toBool, toNum } from '../../lib/format';

type Loan = {
  loan_id: string; brand_name: string; region: string; project_state: string; approval_date: string;
  gross_approval: string | number; default_probability: string | number; risk_band: string;
  reason_1: string | null; reason_2: string | null; reason_3: string | null;
  fdd_risk_tier: string | null; fdd_risk_reasons: string | null; model_version: string; refreshed_at: string | null;
  decision: string; assigned_to: string | null; notes: string | null; decided_by: string | null; decided_at: string | null;
};
type HistoryRow = { event: string; detail: string | null; changed_by: string; changed_at: string };
type SummaryRow = { risk_band: string; decision: string; fdd_risk_tier: string; loans: number; amount: number };
type ListResponse = { rows: Loan[]; total: number; amount: number };

const BANDS = ['High', 'Medium', 'Low'] as const;
const TIERS = ['High', 'Medium', 'Low', 'No FDD on file'] as const;
const DECISION_FILTERS = ['PENDING_REVIEW', 'APPROVED_TO_FUND', 'RESTRUCTURE', 'DECLINED'] as const;
const ACTIONS: { value: string; label: string }[] = [
  { value: 'APPROVED_TO_FUND', label: 'Approve to fund' },
  { value: 'RESTRUCTURE', label: 'Restructure' },
  { value: 'DECLINED', label: 'Decline' },
];

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  return (await r.json()) as T;
}

function hasFdd(tier: string | null | undefined): boolean {
  return !!tier && tier !== 'No FDD on file';
}

export function QueuePage() {
  const [band, setBand] = useState<string>('High');
  const [decision, setDecision] = useState<string>('PENDING_REVIEW');
  const [tier, setTier] = useState<string>('ALL');
  const [brandInput, setBrandInput] = useState('');
  const [brand, setBrand] = useState('');
  const [loans, setLoans] = useState<Loan[] | null>(null);
  const [match, setMatch] = useState<{ total: number; amount: number } | null>(null);
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ loan: Loan; history: HistoryRow[] } | null>(null);
  const [choice, setChoice] = useState<string>('RESTRUCTURE');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const registry = useAnalyticsQuery('registry', {});

  const loadList = useCallback(async () => {
    setError(null);
    try {
      const q = new URLSearchParams({ limit: '50' });
      if (band !== 'ALL') q.set('band', band);
      if (decision !== 'ALL') q.set('decision', decision);
      if (tier !== 'ALL') q.set('tier', tier);
      if (brand) q.set('brand', brand);
      const [list, sum] = await Promise.all([getJson<ListResponse>(`/api/queue?${q.toString()}`), getJson<SummaryRow[]>('/api/queue/summary')]);
      setLoans(list.rows);
      setMatch({ total: Number(list.total), amount: Number(list.amount) });
      setSummary(sum);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [band, decision, tier, brand]);

  // search as the officer types, without a request per keystroke
  useEffect(() => {
    const t = window.setTimeout(() => setBrand(brandInput.trim()), 300);
    return () => window.clearTimeout(t);
  }, [brandInput]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      setDetail(await getJson<{ loan: Loan; history: HistoryRow[] }>(`/api/queue/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const open = (id: string) => {
    setSelected(id);
    setDetail(null);
    setSaved(false);
    setNotes('');
    void loadDetail(id);
  };

  // `reopen` sends the loan back to Pending review; the history keeps both steps
  const save = async (reopen = false) => {
    if (!selected) return;
    setSaving(true);
    setSaved(false);
    try {
      const r = await fetch(`/api/queue/${selected}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: reopen ? 'PENDING_REVIEW' : choice, notes }),
      });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      setSaved(true);
      setNotes('');
      await Promise.all([loadDetail(selected), loadList()]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const pick = (b: string, d?: string, t?: string) => summary.filter((s) => s.risk_band === b && (!d || s.decision === d) && (!t || s.fdd_risk_tier === t));
  const count = (b: string, d?: string, t?: string) => pick(b, d, t).reduce((a, s) => a + Number(s.loans), 0);
  const amount = (b: string, d?: string, t?: string) => pick(b, d, t).reduce((a, s) => a + Number(s.amount), 0);
  const decided = summary.filter((s) => s.decision !== 'PENDING_REVIEW').reduce((a, s) => a + Number(s.loans), 0);
  const maxPd = Math.max(0.01, ...(loans ?? []).map((x) => toNum(x.default_probability) ?? 0));
  const l = detail?.loan;
  const brandFacts = useMemo(() => (l ? registry.data?.find((r) => r.brand_name === l.brand_name && toBool(r.is_current)) : undefined), [registry.data, l]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Underwriting queue"
        lead={
          <>
            <span className="font-medium text-foreground">
              {fmtInt(count('High', 'PENDING_REVIEW'))} High-risk loans worth {fmtUsd(amount('High', 'PENDING_REVIEW'))} are waiting for a decision before funding.
            </span>{' '}
            Open a loan to see why it is flagged, what the brand's disclosure says, and record the decision.
          </>
        }
        right={
          <Chip tone="neutral">
            <CheckCircle2 className="h-3.5 w-3.5" /> {fmtInt(decided)} decided with reasons on record
          </Chip>
        }
      />
      {error && <ErrorNote message={error} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {BANDS.map((b) => (
                <Button key={b} size="sm" variant={band === b ? 'default' : 'outline'} onClick={() => setBand(b)} aria-pressed={band === b}>
                  {b}
                  {!brand && ` · ${fmtInt(count(b, decision === 'ALL' ? undefined : decision, tier === 'ALL' ? undefined : tier))}`}
                </Button>
              ))}
              <Button size="sm" variant={band === 'ALL' ? 'default' : 'outline'} onClick={() => setBand('ALL')} aria-pressed={band === 'ALL'}>
                All bands
              </Button>
              <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
                Status
                <select aria-label="Decision status" className="rounded-md border bg-background px-2 py-1.5 text-sm text-foreground" value={decision} onChange={(e) => setDecision(e.target.value)}>
                  {DECISION_FILTERS.map((d) => (
                    <option key={d} value={d}>
                      {statusLabel(d)}
                    </option>
                  ))}
                  <option value="ALL">All</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input aria-label="Find a brand" className="h-9 w-56" placeholder="Find a brand…" value={brandInput} onChange={(e) => setBrandInput(e.target.value)} maxLength={60} />
              <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
                Brand disclosure
                <select aria-label="Brand disclosure risk tier" className="rounded-md border bg-background px-2 py-1.5 text-sm text-foreground" value={tier} onChange={(e) => setTier(e.target.value)}>
                  <option value="ALL">All</option>
                  {TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <CardDescription>
              {match && loans && match.total > 0 ? (
                <>
                  <span className="font-medium text-foreground">
                    {fmtInt(match.total)} {match.total === 1 ? 'loan' : 'loans'} worth {fmtUsd(match.amount)} match.
                  </span>{' '}
                  Approved, not yet funded; riskiest first{match.total > loans.length ? `, first ${loans.length} shown` : ''}.
                </>
              ) : (
                'Approved, not yet funded; riskiest first.'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {loans === null && !error && <Skeleton className="h-96 w-full" />}
            {loans && loans.length === 0 && <EmptyNote>No loans match these filters. Try another band, status, disclosure tier or brand.</EmptyNote>}
            {loans && loans.length > 0 && (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <Th>Brand</Th>
                    <Th right>Amount</Th>
                    <Th>Default probability</Th>
                    <Th>Brand disclosure</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {loans.map((x) => (
                    <tr
                      key={x.loan_id}
                      tabIndex={0}
                      onClick={() => open(x.loan_id)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open(x.loan_id)}
                      className={`cursor-pointer border-b outline-none last:border-0 hover:bg-muted/70 focus-visible:bg-muted ${selected === x.loan_id ? 'bg-muted' : ''}`}
                    >
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-foreground">{x.brand_name}</div>
                        <div className="text-xs text-muted-foreground">{x.project_state} · approved {String(x.approval_date).slice(0, 10)}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{fmtUsd(x.gross_approval)}</td>
                      <td className="w-48 py-2.5 pr-3">
                        <Meter value={toNum(x.default_probability)} max={maxPd} tone={bandTone(x.risk_band)} label={fmtPct((toNum(x.default_probability) ?? 0) * 100)} />
                      </td>
                      <td className="py-2.5 pr-3">{hasFdd(x.fdd_risk_tier) ? <Band value={x.fdd_risk_tier} /> : <span className="text-xs text-muted-foreground">No FDD on file</span>}</td>
                      <td className="py-2.5">
                        <Status value={x.decision} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <Source>Lakebase table underwriting.queue, refreshed from gold_loan_scores by the pipeline job. Decisions are never overwritten by a refresh.</Source>
          </CardContent>
        </Card>

        <Card className="min-w-0 self-start lg:sticky lg:top-4 lg:col-span-2">
          {!selected && (
            <CardContent className="pt-6">
              <EmptyNote>Select a loan to see its reasons and record a decision.</EmptyNote>
            </CardContent>
          )}
          {selected && !l && (
            <CardContent className="pt-6">
              <Skeleton className="h-96 w-full" />
            </CardContent>
          )}
          {l && (
            <>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3">
                  <span>
                    {l.brand_name} · {l.project_state}
                  </span>
                  <Status value={l.decision} />
                </CardTitle>
                <CardDescription>
                  {fmtUsd(l.gross_approval)} · approved {String(l.approval_date).slice(0, 10)} · {l.region}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 text-sm">
                <div className="flex items-center gap-4 rounded-lg bg-muted/60 p-3">
                  <div className="text-4xl font-semibold tracking-tight">{fmtPct((toNum(l.default_probability) ?? 0) * 100)}</div>
                  <div>
                    <Band value={l.risk_band} /> <span className="text-muted-foreground">risk band</span>
                    <div className="mt-0.5 text-xs text-muted-foreground">Probability of charge-off · model version {l.model_version} · scored {fmtWhen(l.refreshed_at)}</div>
                  </div>
                </div>

                <section>
                  <h3 className="text-sm font-semibold leading-5 tracking-normal text-foreground">Why the model flags it</h3>
                  <ol className="mt-1.5 space-y-1">
                    {[l.reason_1, l.reason_2, l.reason_3].filter((r): r is string => !!r).map((r, i) => (
                      <li key={r} className="flex gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{i + 1}</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-1.5 text-xs text-muted-foreground">Largest factors raising this loan's probability, from information known at approval.</p>
                </section>

                <section>
                  <h3 className="flex items-center gap-2 text-sm font-semibold leading-5 tracking-normal text-foreground">
                    <FileText className="h-4 w-4 text-muted-foreground" /> What the brand's disclosure document says
                  </h3>
                  {hasFdd(l.fdd_risk_tier) ? (
                    <div className="mt-1.5 space-y-2">
                      <div>
                        <Band value={l.fdd_risk_tier} /> <span className="ml-1">{l.fdd_risk_reasons || 'No risk flags in the filing.'}</span>
                      </div>
                      {brandFacts && (
                        <>
                          <dl className="grid grid-cols-3 gap-2 rounded-md border p-2.5 text-xs">
                            <div>
                              <dt className="text-muted-foreground">Franchised outlets, {brandFacts.item20_year}</dt>
                              <dd className="text-sm font-medium tabular-nums">
                                {fmtInt(brandFacts.outlets_start)} → {fmtInt(brandFacts.outlets_end)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Outlets that left</dt>
                              <dd className="text-sm font-medium tabular-nums">{fmtPct(brandFacts.outlet_exit_rate_pct)}</dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Initial investment</dt>
                              <dd className="text-sm font-medium tabular-nums">
                                {fmtUsd(brandFacts.initial_investment_low)} – {fmtUsd(brandFacts.initial_investment_high)}
                              </dd>
                            </div>
                          </dl>
                          {brandFacts.item20_evidence && (
                            <p className="text-xs text-muted-foreground">
                              Quoted from Item 20: <span className="font-mono">“{brandFacts.item20_evidence}”</span>
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Read from {brandFacts.source_format === 'pdf' ? 'the filed PDF by ai_parse_document' : 'pre-extracted text'}; facts by {brandFacts.extract_function}. Context for the officer, not a model input.
                          </p>
                        </>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-muted-foreground">No disclosure document on file for this brand. Add one in the Franchise registry before funding.</p>
                  )}
                </section>

                <section className="space-y-2 border-t pt-4">
                  <h3 className="text-sm font-semibold leading-5 tracking-normal text-foreground">Record the decision</h3>
                  <div className="flex flex-wrap gap-2">
                    {ACTIONS.map((a) => (
                      <Button key={a.value} size="sm" variant={choice === a.value ? 'default' : 'outline'} onClick={() => setChoice(a.value)} aria-pressed={choice === a.value}>
                        {a.label}
                      </Button>
                    ))}
                  </div>
                  <Textarea aria-label="Reason for the decision" rows={2} placeholder="Reason for the decision (kept in the history)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  <div className="flex items-center gap-3">
                    <Button onClick={() => void save()} disabled={saving}>
                      {saving ? 'Saving…' : 'Save decision'}
                    </Button>
                    {l.decision !== 'PENDING_REVIEW' && (
                      <Button variant="ghost" onClick={() => void save(true)} disabled={saving}>
                        <RotateCcw className="h-4 w-4" /> Reopen for review
                      </Button>
                    )}
                    {saved && (
                      <span className="flex items-center gap-1 text-xs text-success">
                        <CheckCircle2 className="h-4 w-4" /> Saved with a history entry
                      </span>
                    )}
                  </div>
                  {l.notes && <p className="text-xs text-muted-foreground">Latest note: {l.notes}</p>}
                </section>

                <section className="border-t pt-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold leading-5 tracking-normal text-foreground">
                    <History className="h-4 w-4 text-muted-foreground" /> History
                  </h3>
                  <ul className="mt-1.5 space-y-1.5 text-xs">
                    {detail.history.map((h, i) => (
                      <li key={`${h.changed_at}-${i}`} className="flex gap-2">
                        <span className="w-28 shrink-0 text-muted-foreground">{fmtWhen(h.changed_at)}</span>
                        <span>
                          <span className="font-medium">{h.event === 'DECISION' ? 'Decision' : h.event === 'QUEUED' ? 'Queued' : 'Re-banded'}</span> · {h.detail} ·{' '}
                          <span className="text-muted-foreground">{h.changed_by}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
