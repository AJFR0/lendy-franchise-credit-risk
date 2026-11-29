import { useAnalyticsQuery, BarChart, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@databricks/appkit-ui/react';
import { Band, Empty, ErrorNote, Kpi, Source } from '../../components/ui-bits';
import { fmtInt, fmtPct, toNum } from '../../lib/format';

const STEPS = [
  ['Raw files', 'Public SBA 7(a) loan tape and FDD filings land in a Unity Catalog volume'],
  ['Lakeflow', 'Cleaned, bad rows quarantined with a reason, FDD facts extracted'],
  ['Unity Catalog', 'Row filter by region, borrower location masked, lineage'],
  ['Model', 'Default probability with three reasons on every loan'],
  ['Lakebase', 'Underwriting queue where officers record decisions'],
  ['Genie + App', 'Questions in plain language and this desk'],
];

export function PortfolioPage() {
  const kpi = useAnalyticsQuery('portfolio_kpis', {});
  const bands = useAnalyticsQuery('band_performance', {});
  const brands = useAnalyticsQuery('top_brands', {});
  const metrics = useAnalyticsQuery('model_metrics', {});
  const k = kpi.data?.[0];
  const metric = (name: string) => metrics.data?.find((m) => m.metric === name);
  const cap = metric('top_decile_share_of_chargeoff_dollars');
  const rate = metric('top_decile_chargeoff_rate');
  const auc = metric('auc');

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Franchise portfolio risk</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Where franchise loans charge off, and what is waiting to be funded. You see {k ? fmtInt(k.regions_visible) : '…'} region(s) under your access.
        </p>
      </div>
      {kpi.error && <ErrorNote message={kpi.error} />}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Charge-off rate" value={fmtPct(k?.chargeoff_rate_pct)} hint={`${fmtInt(k?.charged_off_loans)} of ${fmtInt(k?.resolved_loans)} resolved loans`} loading={kpi.loading} />
        <Kpi label="Charged off" value={k ? `$${toNum(k.charged_off_musd)?.toFixed(0)}M` : '–'} hint="Gross charge-off balance" loading={kpi.loading} />
        <Kpi label="Pending funding" value={fmtInt(k?.pending_loans)} hint={k ? `$${toNum(k.pending_musd)?.toFixed(0)}M approved, not yet disbursed` : undefined} loading={kpi.loading} />
        <Kpi label="Pending, High risk band" value={fmtInt(k?.pending_high_loans)} hint={k ? `$${toNum(k.pending_high_musd)?.toFixed(0)}M to review before funding` : undefined} loading={kpi.loading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="min-w-0">
          <CardHeader><CardTitle>Charge-off rate by approval year (%)</CardTitle></CardHeader>
          <CardContent>
            <BarChart queryKey="chargeoff_by_year" parameters={{}} />
            <Source>gold_loan_scores, resolved loans only. Recent years are still maturing.</Source>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader><CardTitle>Does the model separate risk? Held-out years 2017-2019</CardTitle></CardHeader>
          <CardContent>
            {bands.loading && <Skeleton className="h-24 w-full" />}
            {bands.error && <ErrorNote message={bands.error} />}
            {bands.data && bands.data.length === 0 && <Empty>No test results yet.</Empty>}
            {bands.data && bands.data.length > 0 && (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted-foreground border-b"><th className="py-2">Risk band</th><th className="text-right">Loans</th><th className="text-right">Charge-off rate</th><th className="text-right">Charged off</th></tr></thead>
                <tbody>
                  {bands.data.map((b) => (
                    <tr key={b.risk_band} className="border-b last:border-0">
                      <td className="py-2"><Band value={b.risk_band} /></td>
                      <td className="text-right tabular-nums">{fmtInt(b.loans)}</td>
                      <td className="text-right tabular-nums font-medium">{fmtPct(b.chargeoff_rate_pct)}</td>
                      <td className="text-right tabular-nums">${toNum(b.charged_off_musd)?.toFixed(1)}M</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {cap && rate && auc && (
              <p className="text-sm text-foreground mt-4">
                The riskiest 10% of test loans charged off at {fmtPct((toNum(rate.model) ?? 0) * 100)} and held {fmtPct((toNum(cap.model) ?? 0) * 100)} of charged-off dollars
                (ranking by brand history alone: {fmtPct((toNum(cap.baseline) ?? 0) * 100)}). AUC {toNum(auc.model)?.toFixed(3)} vs {toNum(auc.baseline)?.toFixed(3)}.
              </p>
            )}
            <Source>gold_model_metrics, model version {metrics.data?.[0]?.model_version ?? '…'}. Uses only information known at approval.</Source>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Brands with the highest charge-off rate (30+ resolved loans)</CardTitle></CardHeader>
        <CardContent>
          {brands.loading && <Skeleton className="h-40 w-full" />}
          {brands.error && <ErrorNote message={brands.error} />}
          {brands.data && brands.data.length === 0 && <Empty>No brands meet the threshold.</Empty>}
          {brands.data && brands.data.length > 0 && (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted-foreground border-b"><th className="py-2">Brand</th><th className="text-right">Resolved</th><th className="text-right">Charged off</th><th className="text-right">Rate</th><th className="text-right">Lost</th><th className="text-right">Pending</th><th className="pl-4">FDD risk tier</th></tr></thead>
              <tbody>
                {brands.data.map((b) => (
                  <tr key={b.brand_name} className="border-b last:border-0">
                    <td className="py-2 font-medium">{b.brand_name}</td>
                    <td className="text-right tabular-nums">{fmtInt(b.resolved_loans)}</td>
                    <td className="text-right tabular-nums">{fmtInt(b.charged_off_loans)}</td>
                    <td className="text-right tabular-nums font-medium">{fmtPct(b.chargeoff_rate_pct)}</td>
                    <td className="text-right tabular-nums">${toNum(b.charged_off_musd)?.toFixed(1)}M</td>
                    <td className="text-right tabular-nums">{fmtInt(b.pending_loans)}</td>
                    <td className="pl-4">{b.fdd_risk_tier === 'No FDD on file' ? <span className="text-muted-foreground">No FDD on file</span> : <Band value={b.fdd_risk_tier} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Source>gold_franchise_risk_profile.</Source>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>How these numbers are produced</CardTitle></CardHeader>
        <CardContent>
          <ol className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 text-sm">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="border rounded-md p-3">
                <div className="text-xs text-muted-foreground">Step {i + 1}</div>
                <div className="font-medium text-foreground">{title}</div>
                <div className="text-muted-foreground mt-1">{text}</div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
