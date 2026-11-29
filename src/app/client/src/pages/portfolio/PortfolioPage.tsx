import { useMemo } from 'react';
import { BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton, useAnalyticsQuery } from '@databricks/appkit-ui/react';
import { CheckCircle2, CircleAlert, FileText, LockKeyhole, ShieldCheck } from 'lucide-react';
import { Band, Chip, EmptyNote, ErrorNote, Kpi, Meter, PageHeader, Source, Th } from '../../components/ui-bits';
import { bandTone, fmtInt, fmtMusd, fmtPct, fmtWhen, toNum } from '../../lib/format';

const STEPS: [string, string][] = [
  ['Land', 'Loan tape and FDD filings arrive as raw files in a Unity Catalog volume'],
  ['Clean and check', 'Lakeflow cleans loans, quarantines bad rows, reconciles to source totals'],
  ['Read the FDDs', 'ai_parse_document and ai_extract turn each filing into checked facts'],
  ['Score', 'A default model scores every loan and stores three reasons'],
  ['Govern', 'Unity Catalog filters regions and masks borrower location'],
  ['Decide', 'Officers work the queue in Lakebase; Genie answers questions'],
];

export function PortfolioPage() {
  const kpi = useAnalyticsQuery('portfolio_kpis', {});
  const years = useAnalyticsQuery('chargeoff_by_year', {});
  const bands = useAnalyticsQuery('band_performance', {});
  const brands = useAnalyticsQuery('top_brands', {});
  const metrics = useAnalyticsQuery('model_metrics', {});
  const health = useAnalyticsQuery('data_health', {});
  const appIdentity = useAnalyticsQuery('app_identity_check', {});

  const k = kpi.data?.[0];
  const h = health.data?.[0];
  const metric = (name: string) => metrics.data?.find((m) => m.metric === name);
  const cap = metric('top_decile_share_of_chargeoff_dollars');
  const topRate = metric('top_decile_chargeoff_rate');
  const auc = metric('auc');

  const yearData = useMemo(
    () => (years.data ?? []).map((r) => ({ approval_year: String(r.approval_year), chargeoff_rate_pct: toNum(r.chargeoff_rate_pct) ?? 0 })),
    [years.data],
  );
  const maxBand = Math.max(1, ...(bands.data ?? []).map((b) => toNum(b.chargeoff_rate_pct) ?? 0));
  const maxBrand = Math.max(1, ...(brands.data ?? []).map((b) => toNum(b.chargeoff_rate_pct) ?? 0));
  const regions = toNum(k?.regions_visible);
  const fddAccepted = (toNum(h?.fdd_auto_accepted) ?? 0) + (toNum(h?.fdd_accepted_after_recheck) ?? 0);
  const reconciled = h ? toNum(h.loan_files) === toNum(h.loan_files_reconciled) : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Franchise portfolio risk"
        lead={
          k ? (
            <>
              <span className="font-medium text-foreground">{fmtPct(k.chargeoff_rate_pct)} of resolved franchise loans were charged off.</span>{' '}
              {fmtInt(k.pending_high_loans)} loans worth {fmtMusd(k.pending_high_musd)} are approved, not yet funded, and in the High risk band.
            </>
          ) : (
            'Where the franchise book loses money, and what is waiting to be funded.'
          )
        }
        right={regions !== null && <Chip tone="neutral">Your access: {regions >= 5 ? 'all regions' : `${regions} region${regions === 1 ? '' : 's'}`}</Chip>}
      />
      {kpi.error && <ErrorNote message={kpi.error} />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Charge-off rate" value={fmtPct(k?.chargeoff_rate_pct)} hint={`${fmtInt(k?.charged_off_loans)} of ${fmtInt(k?.resolved_loans)} resolved loans, FY2010-2026`} loading={kpi.loading} />
        <Kpi label="Charged off" value={fmtMusd(k?.charged_off_musd)} hint="Gross charge-off balance, FY2010-2026" loading={kpi.loading} />
        <Kpi label="Pending funding" value={fmtInt(k?.pending_loans)} hint={`${fmtMusd(k?.pending_musd)} approved, not yet disbursed`} loading={kpi.loading} />
        <Kpi label="Pending in High risk band" value={fmtInt(k?.pending_high_loans)} hint={`${fmtMusd(k?.pending_high_musd)} to review before funding`} tone="bad" loading={kpi.loading} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHeader>
            <CardTitle>Charge-off rate by approval year</CardTitle>
            <CardDescription>Share of resolved loans charged off, %, by the year the loan was approved. Loans from 2022 on are still maturing.</CardDescription>
          </CardHeader>
          <CardContent>
            {years.loading && <Skeleton className="h-64 w-full" />}
            {years.error && <ErrorNote message={years.error} />}
            {!years.loading && !years.error && yearData.length === 0 && <EmptyNote>No resolved loans in your regions yet.</EmptyNote>}
            {yearData.length > 0 && (
              <BarChart
                data={yearData}
                xKey="approval_year"
                yKey="chargeoff_rate_pct"
                orientation="horizontal"
                height={260}
                showLegend={false}
                valueFormatter={(v) => `${Number(v).toFixed(1)}%`}
                ariaLabel="Charge-off rate by approval year"
              />
            )}
            <Source>gold_loan_scores, resolved loans only.</Source>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle>The model separates risk on loans it had not seen</CardTitle>
            <CardDescription>Charge-off rate by risk band, loans approved 2017-2019 (held out from training).</CardDescription>
          </CardHeader>
          <CardContent>
            {bands.loading && <Skeleton className="h-32 w-full" />}
            {bands.error && <ErrorNote message={bands.error} />}
            {bands.data && bands.data.length === 0 && <EmptyNote>No test results yet.</EmptyNote>}
            {bands.data && bands.data.length > 0 && (
              <div className="space-y-3">
                {bands.data.map((b) => (
                  <div key={b.risk_band} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
                    <div>
                      <Band value={b.risk_band} />
                      <div className="mt-0.5 text-xs text-muted-foreground">{fmtInt(b.loans)} loans</div>
                    </div>
                    <Meter value={toNum(b.chargeoff_rate_pct)} max={maxBand} tone={bandTone(b.risk_band)} label={fmtPct(b.chargeoff_rate_pct)} />
                  </div>
                ))}
              </div>
            )}
            {cap && topRate && auc && (
              <p className="mt-4 border-t pt-3 text-sm text-foreground">
                The riskiest 10% of these loans charged off at <span className="font-semibold">{fmtPct((toNum(topRate.model) ?? 0) * 100)}</span> and held{' '}
                {fmtPct((toNum(cap.model) ?? 0) * 100)} of charged-off dollars. Ranking by brand history alone: {fmtPct((toNum(cap.baseline) ?? 0) * 100)}.
              </p>
            )}
            <Source>
              gold_model_metrics, model version {metrics.data?.[0]?.model_version ?? '…'}; AUC {toNum(auc?.model)?.toFixed(3) ?? '…'} vs baseline{' '}
              {toNum(auc?.baseline)?.toFixed(3) ?? '…'}. Features known at approval only.
            </Source>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Losses concentrate in a few brands</CardTitle>
          <CardDescription>Brands with the highest charge-off rate (at least 30 resolved loans), next to what their disclosure document says.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {brands.loading && <Skeleton className="h-64 w-full" />}
          {brands.error && <ErrorNote message={brands.error} />}
          {brands.data && brands.data.length === 0 && <EmptyNote>No brand has 30 resolved loans in your regions.</EmptyNote>}
          {brands.data && brands.data.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <Th>Brand</Th>
                  <Th>Charge-off rate</Th>
                  <Th right>Charged off / resolved</Th>
                  <Th right>Lost</Th>
                  <Th right>Pending now</Th>
                  <Th>FDD risk tier</Th>
                </tr>
              </thead>
              <tbody>
                {brands.data.map((b) => (
                  <tr key={b.brand_name} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">{b.brand_name}</td>
                    <td className="w-64 py-2 pr-3">
                      <Meter value={toNum(b.chargeoff_rate_pct)} max={maxBrand} tone="bad" label={fmtPct(b.chargeoff_rate_pct)} />
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {fmtInt(b.charged_off_loans)} / {fmtInt(b.resolved_loans)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmtMusd(b.charged_off_musd)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmtInt(b.pending_loans)}</td>
                    <td className="py-2">{b.fdd_risk_tier === 'No FDD on file' ? <span className="text-xs text-muted-foreground">No FDD on file</span> : <Band value={b.fdd_risk_tier} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Source>gold_franchise_risk_profile.</Source>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Can these numbers be trusted today?</CardTitle>
          <CardDescription>Checks the pipeline ran before anything reached this screen.</CardDescription>
        </CardHeader>
        <CardContent>
          {health.loading && <Skeleton className="h-20 w-full" />}
          {health.error && <ErrorNote message={health.error} />}
          {h && (
            <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2 lg:grid-cols-4">
              <div className="flex gap-3">
                {reconciled ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" /> : <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />}
                <div>
                  <div className="font-medium text-foreground">
                    {fmtInt(h.loan_files_reconciled)} of {fmtInt(h.loan_files)} loan files reconciled
                  </div>
                  <div className="text-muted-foreground">Rows and dollars landed match what the source said it sent.</div>
                </div>
              </div>
              <div className="flex gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <div>
                  <div className="font-medium text-foreground">{fmtInt(h.quarantined_loans)} loan rows quarantined</div>
                  <div className="text-muted-foreground">Kept with the reason, out of {fmtInt((toNum(h.clean_loans) ?? 0) + (toNum(h.quarantined_loans) ?? 0))} landed.</div>
                </div>
              </div>
              <div className="flex gap-3">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                <div>
                  <div className="font-medium text-foreground">
                    {fmtInt(fddAccepted)} of {fmtInt(h.fdd_catalogued)} FDD filings accepted
                  </div>
                  <div className="text-muted-foreground">
                    {fmtInt(h.fdd_needs_review)} need review, {fmtInt(h.fdd_held_back)} held back. {fmtInt(h.fdd_pdfs_parsed)} PDFs parsed ({fmtInt(h.pdf_pages_parsed)} pages).
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <div>
                  <div className="font-medium text-foreground">Scored {fmtWhen(h.scored_at)}</div>
                  <div className="text-muted-foreground">Model version {h.model_version}, registered in Unity Catalog.</div>
                </div>
              </div>
            </div>
          )}
          {appIdentity.data?.[0] && (
            <div className="mt-4 flex gap-3 rounded-md bg-muted/60 p-3 text-sm">
              <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <span className="font-medium text-foreground">This app's own identity can see {fmtInt(appIdentity.data[0].loans_visible_to_app_identity)} loans.</span>{' '}
                <span className="text-muted-foreground">
                  Everything on this screen is read with your permissions, not the app's. Deployed, the app's service principal has no entitlement, so Unity Catalog returns it zero rows.
                </span>
              </div>
            </div>
          )}
          <ol className="mt-5 grid grid-cols-2 gap-2 border-t pt-4 text-xs md:grid-cols-3 lg:grid-cols-6">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-md bg-muted/60 p-2.5">
                <div className="font-medium text-foreground">
                  {i + 1}. {title}
                </div>
                <div className="mt-0.5 text-muted-foreground">{text}</div>
              </li>
            ))}
          </ol>
          <Source>gold_data_health and gold_load_reconciliation, refreshed by the same job that scores the loans.</Source>
        </CardContent>
      </Card>
    </div>
  );
}
