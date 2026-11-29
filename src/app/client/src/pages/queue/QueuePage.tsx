import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@databricks/appkit-ui/react';
import { Band, Empty, ErrorNote, Source } from '../../components/ui-bits';
import { fmtInt, fmtUsd, toNum } from '../../lib/format';

type Loan = {
  loan_id: string; brand_name: string; region: string; project_state: string; approval_date: string;
  gross_approval: string | number; default_probability: string | number; risk_band: string;
  reason_1: string | null; reason_2: string | null; reason_3: string | null;
  fdd_risk_tier: string | null; fdd_risk_reasons: string | null; model_version: string;
  decision: string; assigned_to: string | null; notes: string | null; decided_by: string | null; decided_at: string | null;
};
type HistoryRow = { event: string; detail: string | null; changed_by: string; changed_at: string };
type SummaryRow = { risk_band: string; decision: string; loans: number; amount: number };

const DECISIONS: Record<string, string> = {
  PENDING_REVIEW: 'Pending review', APPROVED_TO_FUND: 'Approved to fund', DECLINED: 'Declined', RESTRUCTURE: 'Restructure',
};
const BANDS = ['High', 'Medium', 'Low'];

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  return (await r.json()) as T;
}

export function QueuePage() {
  const [band, setBand] = useState('High');
  const [decision, setDecision] = useState('PENDING_REVIEW');
  const [loans, setLoans] = useState<Loan[] | null>(null);
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ loan: Loan; history: HistoryRow[] } | null>(null);
  const [newDecision, setNewDecision] = useState('DECLINED');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setError(null);
    try {
      const q = new URLSearchParams({ limit: '50' });
      if (band !== 'ALL') q.set('band', band);
      if (decision !== 'ALL') q.set('decision', decision);
      setLoans(await getJson<Loan[]>(`/api/queue?${q.toString()}`));
      setSummary(await getJson<SummaryRow[]>('/api/queue/summary'));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [band, decision]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      setDetail(await getJson<{ loan: Loan; history: HistoryRow[] }>(`/api/queue/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => { void loadList(); }, [loadList]);
  useEffect(() => { if (selected) { setDetail(null); setSaved(null); setNotes(''); void loadDetail(selected); } }, [selected, loadDetail]);

  const save = async () => {
    if (!selected) return;
    setSaving(true); setSaved(null);
    try {
      const r = await fetch(`/api/queue/${selected}/decision`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision: newDecision, notes }),
      });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      setSaved('Decision saved to the underwriting queue with a history entry.');
      await loadDetail(selected); await loadList();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const count = (b: string, pendingOnly: boolean) =>
    summary.filter((s) => s.risk_band === b && (!pendingOnly || s.decision === 'PENDING_REVIEW')).reduce((a, s) => a + Number(s.loans), 0);
  const decided = summary.filter((s) => s.decision !== 'PENDING_REVIEW').reduce((a, s) => a + Number(s.loans), 0);
  const l = detail?.loan;

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Underwriting queue</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Loans approved but not yet funded, riskiest first. Open a loan to see why it is flagged and record the decision.
        </p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
        {BANDS.map((b) => (
          <Card key={b}><CardContent className="pt-4"><Band value={b} /><div className="text-2xl font-semibold mt-1">{fmtInt(count(b, true))}</div><div className="text-xs text-muted-foreground">pending review of {fmtInt(count(b, false))}</div></CardContent></Card>
        ))}
        <Card><CardContent className="pt-4"><div className="text-xs uppercase text-muted-foreground">Decided</div><div className="text-2xl font-semibold mt-1">{fmtInt(decided)}</div><div className="text-xs text-muted-foreground">with reasons on record</div></CardContent></Card>
      </div>
      {error && <ErrorNote message={error} />}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3 min-w-0">
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-3">
              <span>Queue</span>
              <label className="text-sm font-normal text-muted-foreground">Risk band{' '}
                <select aria-label="Risk band" className="border rounded px-2 py-1 bg-background text-foreground" value={band} onChange={(e) => setBand(e.target.value)}>
                  <option value="ALL">All</option>{BANDS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label className="text-sm font-normal text-muted-foreground">Decision{' '}
                <select aria-label="Decision" className="border rounded px-2 py-1 bg-background text-foreground" value={decision} onChange={(e) => setDecision(e.target.value)}>
                  <option value="ALL">All</option>{Object.entries(DECISIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {loans === null && !error && <Skeleton className="h-64 w-full" />}
            {loans && loans.length === 0 && <Empty>No loans match these filters.</Empty>}
            {loans && loans.length > 0 && (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted-foreground border-b"><th className="py-2">Brand</th><th>State</th><th className="text-right">Amount</th><th className="text-right">Default prob.</th><th className="pl-3">Band</th><th>FDD tier</th><th>Decision</th></tr></thead>
                <tbody>
                  {loans.map((x) => (
                    <tr key={x.loan_id} onClick={() => setSelected(x.loan_id)} className={`border-b last:border-0 cursor-pointer hover:bg-muted ${selected === x.loan_id ? 'bg-muted' : ''}`}>
                      <td className="py-2 font-medium">{x.brand_name}</td><td>{x.project_state}</td>
                      <td className="text-right tabular-nums">{fmtUsd(x.gross_approval)}</td>
                      <td className="text-right tabular-nums font-medium">{((toNum(x.default_probability) ?? 0) * 100).toFixed(1)}%</td>
                      <td className="pl-3"><Band value={x.risk_band} /></td>
                      <td>{x.fdd_risk_tier && x.fdd_risk_tier !== 'No FDD on file' ? <Band value={x.fdd_risk_tier} /> : <span className="text-xs text-muted-foreground">No FDD</span>}</td>
                      <td className="text-xs">{DECISIONS[x.decision] ?? x.decision}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <Source>Lakebase table underwriting.queue, refreshed from gold_loan_scores by the pipeline job. Showing up to 50 loans.</Source>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 min-w-0">
          <CardHeader><CardTitle>{l ? `${l.brand_name}, ${l.project_state}` : 'Loan detail'}</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            {!selected && <Empty>Select a loan to see its reasons and record a decision.</Empty>}
            {selected && !l && <Skeleton className="h-64 w-full" />}
            {l && (
              <>
                <div className="flex items-center gap-3">
                  <div className="text-3xl font-semibold">{((toNum(l.default_probability) ?? 0) * 100).toFixed(1)}%</div>
                  <div><Band value={l.risk_band} /><div className="text-xs text-muted-foreground mt-1">default probability · {fmtUsd(l.gross_approval)} · approved {String(l.approval_date).slice(0, 10)}</div></div>
                </div>
                <div>
                  <div className="font-medium text-foreground">Why the model flags it</div>
                  <ol className="list-decimal ml-5 mt-1 space-y-0.5">
                    {[l.reason_1, l.reason_2, l.reason_3].filter(Boolean).map((r) => <li key={r}>{r}</li>)}
                  </ol>
                  <div className="text-xs text-muted-foreground mt-1">Model version {l.model_version}; factors known at approval only.</div>
                </div>
                <div>
                  <div className="font-medium text-foreground">What the brand's FDD discloses</div>
                  <div className="mt-1">{l.fdd_risk_tier && l.fdd_risk_tier !== 'No FDD on file' ? <><Band value={l.fdd_risk_tier} /> <span className="ml-1">{l.fdd_risk_reasons || 'No risk flags in the filing.'}</span></> : <span className="text-muted-foreground">No FDD on file for this brand. Request one before funding.</span>}</div>
                </div>
                <div className="border-t pt-3 space-y-2">
                  <div className="font-medium text-foreground">Decision <span className="font-normal text-muted-foreground">(current: {DECISIONS[l.decision] ?? l.decision}{l.decided_by ? ` by ${l.decided_by}` : ''})</span></div>
                  <select aria-label="New decision" className="border rounded px-2 py-1 bg-background text-foreground w-full" value={newDecision} onChange={(e) => setNewDecision(e.target.value)}>
                    {Object.entries(DECISIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <textarea aria-label="Notes" className="border rounded px-2 py-1 bg-background text-foreground w-full" rows={2} placeholder="Reason for the decision (kept in the history)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  <Button onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : 'Save decision'}</Button>
                  {saved && <div className="text-emerald-700 text-xs">{saved}</div>}
                  {l.notes && <div className="text-xs text-muted-foreground">Latest note: {l.notes}</div>}
                </div>
                <div className="border-t pt-3">
                  <div className="font-medium text-foreground">History</div>
                  <ul className="mt-1 space-y-1 text-xs">
                    {detail.history.map((h, i) => (
                      <li key={`${h.changed_at}-${i}`}><span className="text-muted-foreground">{String(h.changed_at).slice(0, 19).replace('T', ' ')}</span> · {h.event} · {h.detail} · <span className="text-muted-foreground">{h.changed_by}</span></li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
