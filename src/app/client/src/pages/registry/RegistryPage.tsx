import { useAnalyticsQuery, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@databricks/appkit-ui/react';
import { Band, Empty, ErrorNote, Source } from '../../components/ui-bits';
import { fmtInt, fmtPct, fmtUsd } from '../../lib/format';

export function RegistryPage() {
  const reg = useAnalyticsQuery('registry', {});
  const flagged = useAnalyticsQuery('flagged_filings', {});
  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Franchise registry</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Facts read from each brand's Franchise Disclosure Document by the model, next to how the brand's loans performed. Every figure can be checked against the quoted row.
        </p>
      </div>
      <Card>
        <CardHeader><CardTitle>Brands with a verified FDD on file</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {reg.loading && <Skeleton className="h-64 w-full" />}
          {reg.error && <ErrorNote message={reg.error} />}
          {reg.data && reg.data.length === 0 && <Empty>No verified filings yet.</Empty>}
          {reg.data && reg.data.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b">
                  <th className="py-2">Brand</th><th>FDD risk tier</th><th className="text-right">Outlets</th><th className="text-right">Exit rate</th>
                  <th className="text-right">Initial investment</th><th className="text-right">Royalty</th><th className="text-right">Loan charge-off rate</th><th className="pl-4">Why / evidence from Item 20</th>
                </tr>
              </thead>
              <tbody>
                {reg.data.map((r) => (
                  <tr key={r.brand_name} className="border-b last:border-0 align-top">
                    <td className="py-2 font-medium">{r.brand_name}</td>
                    <td><Band value={r.fdd_risk_tier} /></td>
                    <td className="text-right tabular-nums">{fmtInt(r.outlets_start)} → {fmtInt(r.outlets_end)}<div className="text-xs text-muted-foreground">{r.fdd_outlet_year ?? ''}</div></td>
                    <td className="text-right tabular-nums">{fmtPct(r.outlet_exit_rate_pct)}</td>
                    <td className="text-right tabular-nums">{fmtUsd(r.initial_investment_low)} – {fmtUsd(r.initial_investment_high)}</td>
                    <td className="text-right tabular-nums">{fmtPct(r.royalty_pct)}</td>
                    <td className="text-right tabular-nums">{fmtPct(r.chargeoff_rate_pct)}<div className="text-xs text-muted-foreground">{fmtInt(r.resolved_loans)} resolved</div></td>
                    <td className="pl-4 max-w-md">
                      <div>{r.fdd_risk_reasons || <span className="text-muted-foreground">No risk flags</span>}</div>
                      {r.item20_evidence && <div className="text-xs text-muted-foreground mt-1 font-mono">“{r.item20_evidence}”</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Source>gold_franchise_risk_profile. Extracted by {reg.data?.[0]?.extract_model ?? '…'} (prompt {reg.data?.[0]?.prompt_version ?? '…'}) inside the Lakeflow pipeline. FDD facts are context for the underwriter, not inputs to the default model.</Source>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Filings held back by the brand check</CardTitle></CardHeader>
        <CardContent>
          {flagged.loading && <Skeleton className="h-16 w-full" />}
          {flagged.error && <ErrorNote message={flagged.error} />}
          {flagged.data && flagged.data.length === 0 && <Empty>Every filing matches the brand it was catalogued under.</Empty>}
          {flagged.data && flagged.data.length > 0 && (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted-foreground border-b"><th className="py-2">Catalogued as</th><th>The document says</th><th>File</th></tr></thead>
              <tbody>
                {flagged.data.map((f) => (
                  <tr key={f.file_name} className="border-b last:border-0"><td className="py-2">{f.catalogued_as}</td><td className="font-medium">{f.document_says}</td><td className="text-xs text-muted-foreground">{f.file_name}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          <Source>silver_franchise_registry where the franchisor named in the document does not match the catalogued brand. These never reach the registry above.</Source>
        </CardContent>
      </Card>
    </div>
  );
}
