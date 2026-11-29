import { Fragment, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Skeleton, useAnalyticsQuery } from '@databricks/appkit-ui/react';
import { ArrowRight, ChevronDown, ChevronRight, FileText, FileUp, ScanText } from 'lucide-react';
import { Band, Chip, EmptyNote, ErrorNote, Meter, PageHeader, Source, Status, Th } from '../../components/ui-bits';
import { fmtInt, fmtPct, fmtUsd, toBool, toNum, type Tone } from '../../lib/format';

type UploadState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'done'; message: string } | { kind: 'error'; message: string };

function exitTone(pct: number | null): Tone {
  if (pct === null) return 'neutral';
  if (pct >= 10) return 'bad';
  if (pct >= 5) return 'warn';
  return 'good';
}

function SourceChip({ format }: { format: string | null | undefined }) {
  return format === 'pdf' ? (
    <Chip tone="neutral">
      <ScanText className="h-3.5 w-3.5" /> PDF · ai_parse_document
    </Chip>
  ) : (
    <Chip tone="neutral">
      <FileText className="h-3.5 w-3.5" /> Text
    </Chip>
  );
}

export function RegistryPage() {
  const reg = useAnalyticsQuery('registry', {});
  const health = useAnalyticsQuery('data_health', {});
  const [open, setOpen] = useState<string | null>(null);
  const [brand, setBrand] = useState('');
  const [upload, setUpload] = useState<UploadState>({ kind: 'idle' });
  const fileRef = useRef<HTMLInputElement>(null);

  const h = health.data?.[0];
  const rows = reg.data ?? [];
  const accepted = useMemo(() => rows.filter((r) => r.review_status === 'AUTO_ACCEPTED' || r.review_status === 'ACCEPTED_AFTER_RECHECK'), [rows]);
  const attention = useMemo(() => rows.filter((r) => r.review_status === 'NEEDS_REVIEW' || r.review_status === 'HELD_BACK'), [rows]);
  const maxExit = Math.max(1, ...accepted.map((r) => toNum(r.outlet_exit_rate_pct) ?? 0));
  const acceptedCount = (toNum(h?.fdd_auto_accepted) ?? 0) + (toNum(h?.fdd_accepted_after_recheck) ?? 0);

  const submit = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file || brand.trim().length < 2) {
      setUpload({ kind: 'error', message: 'Choose a PDF and give the brand name.' });
      return;
    }
    setUpload({ kind: 'busy' });
    try {
      const r = await fetch(`/api/fdd/upload?brand=${encodeURIComponent(brand.trim())}`, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file });
      const body = (await r.json()) as { error?: string; file_name?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status} ${r.statusText}`);
      setUpload({ kind: 'done', message: `${body.file_name} landed in the volume. The pipeline starts within about a minute; the filing appears here once it has been parsed and checked.` });
      setBrand('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (e) {
      setUpload({ kind: 'error', message: (e as Error).message });
    }
  };

  const stages: { label: string; value: string; note: string }[] = h
    ? [
        { label: 'Landed', value: fmtInt(h.fdd_filings_landed), note: 'raw filings in the volume' },
        { label: 'Parsed from PDF', value: fmtInt(h.fdd_pdfs_parsed), note: `${fmtInt(h.pdf_pages_parsed)} pages, ${fmtInt(h.pdf_tables_found)} tables found` },
        { label: 'Read twice', value: fmtInt(h.fdd_catalogued), note: 'ai_extract, then an independent second reader' },
        { label: 'Accepted', value: fmtInt(acceptedCount), note: `${fmtInt(h.fdd_auto_accepted)} where both readers agree` },
        { label: 'Need a person', value: fmtInt((toNum(h.fdd_needs_review) ?? 0) + (toNum(h.fdd_held_back) ?? 0)), note: `${fmtInt(h.fdd_needs_review)} to review, ${fmtInt(h.fdd_held_back)} held back` },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Franchise registry"
        lead={
          h ? (
            <>
              <span className="font-medium text-foreground">{fmtInt(h.brands_with_accepted_fdd)} brands have a checked disclosure document on file.</span> Each fact is read from the filing by AI, checked, and shown
              with the row it came from.
            </>
          ) : (
            'Facts read from each brand’s Franchise Disclosure Document, next to how the brand’s loans performed.'
          )
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>From a filed document to a checked fact</CardTitle>
          <CardDescription>What happened to every filing in the latest pipeline run. Each filing is parsed and extracted once, when it lands.</CardDescription>
        </CardHeader>
        <CardContent>
          {health.loading && <Skeleton className="h-20 w-full" />}
          {health.error && <ErrorNote message={health.error} />}
          {stages.length > 0 && (
            <div className="flex flex-wrap items-stretch gap-2">
              {stages.map((s, i) => (
                <Fragment key={s.label}>
                  <div className="min-w-40 flex-1 rounded-lg border bg-card p-3">
                    <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{s.label}</div>
                    <div className="text-2xl font-semibold tracking-tight">{s.value}</div>
                    <div className="text-xs text-muted-foreground">{s.note}</div>
                  </div>
                  {i < stages.length - 1 && <ArrowRight className="hidden h-5 w-5 self-center text-muted-foreground lg:block" />}
                </Fragment>
              ))}
            </div>
          )}
          <Source>gold_data_health. PDFs are parsed by ai_parse_document; pre-extracted text filings skip that step.</Source>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Brands with a checked filing</CardTitle>
          <CardDescription>Share of franchised outlets that left the system in the filing's latest year, next to the brand's loan charge-off rate. Select a row for the detail.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {reg.loading && <Skeleton className="h-96 w-full" />}
          {reg.error && <ErrorNote message={reg.error} />}
          {!reg.loading && !reg.error && accepted.length === 0 && <EmptyNote>No accepted filings yet. Add one below.</EmptyNote>}
          {accepted.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <Th />
                  <Th>Brand</Th>
                  <Th>Disclosure risk</Th>
                  <Th>Outlets that left</Th>
                  <Th right>Franchised outlets</Th>
                  <Th right>Initial investment</Th>
                  <Th right>Loan charge-off rate</Th>
                  <Th>Read from</Th>
                </tr>
              </thead>
              <tbody>
                {accepted.map((r) => {
                  const isOpen = open === r.file_name;
                  const isCurrent = toBool(r.is_current);
                  const exit = toNum(r.outlet_exit_rate_pct);
                  return (
                    <Fragment key={r.file_name}>
                      <tr
                        tabIndex={0}
                        onClick={() => setOpen(isOpen ? null : r.file_name)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setOpen(isOpen ? null : r.file_name)}
                        className={`cursor-pointer border-b outline-none hover:bg-muted/70 focus-visible:bg-muted ${isOpen ? 'bg-muted/70' : ''}`}
                      >
                        <td className="py-2.5 pr-1 text-muted-foreground">{isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</td>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-foreground">{r.brand_name}</div>
                          <div className="text-xs text-muted-foreground">
                            Filing year {r.issuance_year ?? '–'}
                            {!isCurrent && ' · older filing'}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">{isCurrent ? <Band value={r.fdd_risk_tier} /> : <span className="text-xs text-muted-foreground">–</span>}</td>
                        <td className="w-44 py-2.5 pr-3">
                          <Meter value={exit} max={maxExit} tone={exitTone(exit)} label={fmtPct(exit)} />
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {fmtInt(r.outlets_start)} → {fmtInt(r.outlets_end)}
                          <div className="text-xs text-muted-foreground">{r.item20_year ?? ''}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {fmtUsd(r.initial_investment_low)} – {fmtUsd(r.initial_investment_high)}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {fmtPct(r.chargeoff_rate_pct)}
                          <div className="text-xs text-muted-foreground">{fmtInt(r.resolved_loans)} resolved</div>
                        </td>
                        <td className="py-2.5">
                          <SourceChip format={r.source_format} />
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="border-b bg-muted/40">
                          <td />
                          <td colSpan={7} className="py-3 pr-3">
                            <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
                              <div>
                                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Outlet movement, {r.item20_year}</div>
                                <div className="mt-1 tabular-nums">
                                  Opened {fmtInt(r.outlets_opened)} · terminated {fmtInt(r.terminations)} · not renewed {fmtInt(r.non_renewals)} · reacquired {fmtInt(r.reacquired)} · ceased {fmtInt(r.ceased_other)} ·
                                  transfers {fmtInt(r.transfers)}
                                </div>
                                {r.item20_evidence && <div className="mt-1 font-mono text-xs text-muted-foreground">“{r.item20_evidence}”</div>}
                              </div>
                              <div>
                                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Fees and performance</div>
                                <div className="mt-1">
                                  Franchise fee {fmtUsd(r.initial_franchise_fee)} · royalty {r.royalty_pct === null ? 'not a percentage' : fmtPct(r.royalty_pct)}
                                </div>
                                <div className="text-xs text-muted-foreground">{r.royalty_note}</div>
                                <div className="mt-1">
                                  Item 19 performance figures: {toBool(r.has_financial_performance_rep) ? 'provided' : 'not provided'}
                                  {toNum(r.avg_unit_revenue) !== null && ` · average unit revenue ${fmtUsd(r.avg_unit_revenue)}`}
                                </div>
                                <div>Litigation matters disclosed: {fmtInt(r.litigation_case_count)}</div>
                              </div>
                              <div>
                                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">How it was checked</div>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  <Status value={r.review_status} />
                                  {toNum(r.min_outlet_confidence) !== null && <span className="text-xs text-muted-foreground">lowest confidence on outlet counts {toNum(r.min_outlet_confidence)?.toFixed(2)}</span>}
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground">
                                  Franchisor named in the document: {String(r.franchisor_name ?? 'not found').replace(/\.+$/, '')}. {r.review_reasons}
                                </div>
                                {isCurrent && r.fdd_risk_reasons && <div className="mt-1 text-xs">Risk tier reasons: {r.fdd_risk_reasons}</div>}
                                {!isCurrent && <div className="mt-1 text-xs text-muted-foreground">Older filing: kept for the trend, not used for the risk tier.</div>}
                                <Link to={`/registry/filing?file=${encodeURIComponent(r.file_name)}`} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-foreground underline underline-offset-4 hover:text-primary">
                                  See how this filing was read <ArrowRight className="h-4 w-4" />
                                </Link>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
          <Source>silver_franchise_registry and gold_franchise_risk_profile. Disclosure facts are context for the underwriter, not inputs to the default model.</Source>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Filings that need a person</CardTitle>
            <CardDescription>These never reach the registry above or the brand risk tier until someone resolves them.</CardDescription>
          </CardHeader>
          <CardContent>
            {reg.loading && <Skeleton className="h-24 w-full" />}
            {!reg.loading && attention.length === 0 && <EmptyNote>Every filing passed its checks.</EmptyNote>}
            {attention.length > 0 && (
              <ul className="divide-y text-sm">
                {attention.map((r) => (
                  <li key={r.file_name} className="flex flex-wrap items-start gap-3 py-2.5">
                    <Status value={r.review_status} />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-foreground">
                        {r.brand_name} <span className="font-normal text-muted-foreground">· {r.source_format === 'pdf' ? 'PDF' : 'text'} filing</span>
                      </div>
                      <div className="text-muted-foreground">{r.review_reasons}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Source>silver_franchise_registry, review_status NEEDS_REVIEW or HELD_BACK.</Source>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileUp className="h-5 w-5 text-muted-foreground" /> Add a filing
            </CardTitle>
            <CardDescription>Upload a brand's FDD as a PDF. It lands in the governed volume, is parsed and checked by the pipeline, and appears above without anyone re-running the rest.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Brand</span>
              <Input aria-label="Brand" className="mt-1" placeholder="For example: Crumbl" value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={60} />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">FDD file (PDF, up to 60 MB)</span>
              <input ref={fileRef} aria-label="FDD file" type="file" accept="application/pdf" className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-muted file:px-3 file:py-1.5 file:text-sm" />
            </label>
            <Button onClick={() => void submit()} disabled={upload.kind === 'busy'}>
              {upload.kind === 'busy' ? 'Uploading…' : 'Upload to the pipeline'}
            </Button>
            {upload.kind === 'done' && <p className="text-xs text-success">{upload.message}</p>}
            {upload.kind === 'error' && <ErrorNote message={upload.message} />}
            <p className="text-xs text-muted-foreground">The pipeline checks that the document names the brand you gave. If it does not, the filing is held back.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
