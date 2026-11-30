import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton, useAnalyticsQuery } from '@databricks/appkit-ui/react';
import { sql } from '@databricks/appkit-ui/js';
import { ArrowLeft, CheckCircle2, CircleAlert, FileText, ScanText } from 'lucide-react';
import { Chip, EmptyNote, ErrorNote, Meter, PageHeader, Source, Status, Th } from '../../components/ui-bits';
import { fmtInt, toNum, type Tone } from '../../lib/format';

// The outlet counts both readers extract, in the order the FTC Franchise Rule fixes for Item 20.
const OUTLET_FIELDS: [string, string][] = [
  ['item20_year', 'Year of the outlet table'],
  ['outlets_start', 'Outlets at the start of the year'],
  ['outlets_opened', 'Opened'],
  ['terminations', 'Terminated'],
  ['non_renewals', 'Not renewed'],
  ['reacquired', 'Reacquired by the franchisor'],
  ['ceased_other', 'Ceased for other reasons'],
  ['outlets_end', 'Outlets at the end of the year'],
];
type Kind = 'text' | 'usd' | 'pct' | 'int' | 'bool';
const OTHER_FIELDS: [string, string, Kind][] = [
  ['franchisor_name', 'Franchisor on the cover', 'text'],
  ['brand_trade_name', 'Brand', 'text'],
  ['issuance_year', 'Year issued', 'text'],
  ['initial_investment_low', 'Initial investment, low', 'usd'],
  ['initial_investment_high', 'Initial investment, high', 'usd'],
  ['initial_franchise_fee', 'Initial franchise fee', 'usd'],
  ['royalty_pct', 'Royalty', 'pct'],
  ['has_financial_performance_rep', 'Item 19 performance figures', 'bool'],
  ['avg_unit_revenue', 'Average unit revenue', 'usd'],
  ['litigation_case_count', 'Litigation matters disclosed', 'int'],
  ['transfers', 'Outlet transfers', 'int'],
];
const ITEMS: [string, string][] = [
  ['item3_chars', 'Item 3 · Litigation'],
  ['item5_chars', 'Item 5 · Initial fees'],
  ['item6_chars', 'Item 6 · Other fees'],
  ['item7_chars', 'Item 7 · Initial investment'],
  ['item19_chars', 'Item 19 · Performance'],
  ['item20_chars', 'Item 20 · Outlets'],
];

function show(value: string | null | undefined, kind: Kind): string {
  if (value === null || value === undefined || value === '') return 'not stated';
  const n = toNum(value);
  if (kind === 'usd') return n === null ? value : `$${Math.round(n).toLocaleString('en-US')}`;
  if (kind === 'pct') return n === null ? value : `${n}%`;
  if (kind === 'int') return n === null ? value : fmtInt(n);
  if (kind === 'bool') return value === 'true' ? 'provided' : 'not provided';
  return value;
}

/** Document text can contain table markup. Turn a cited span into plain reading text; never inject it as HTML. */
function plain(s: string | null | undefined): string {
  if (!s) return '';
  return s
    .replace(/===[^=]*===/g, ' ')
    .replace(/^[^<>]*>/, '')
    .replace(/<[^<>]*$/, '')
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, ' | ')
    .replace(/<\/tr>\s*<tr[^>]*>/gi, ' / ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type ParsedTable = { caption: string; rows: string[][] };
/** Read the tables out of the parsed Item text as rows of cell text (a detached document: nothing is executed or loaded). */
function parseTables(text: string): ParsedTable[] {
  // line breaks inside a cell would otherwise glue two words together
  const doc = new DOMParser().parseFromString(`<div id="root">${text.replace(/<br\s*\/?>/gi, ' ')}</div>`, 'text/html');
  const root = doc.getElementById('root');
  if (!root) return [];
  const out: ParsedTable[] = [];
  let before = '';
  root.childNodes.forEach((node) => {
    if (node.nodeName === 'TABLE') {
      const rows = Array.from((node as Element).querySelectorAll('tr')).map((tr) => Array.from(tr.querySelectorAll('th,td')).map((c) => (c.textContent ?? '').replace(/\s+/g, ' ').trim()));
      const tail = before.replace(/\s+/g, ' ').slice(-240);
      const at = tail.search(/table\s+no\.?\s*\d/i);
      // a cell merged down the first column leaves later rows one cell short: pad them on the left so columns line up
      const width = Math.max(0, ...rows.map((r) => r.length));
      const padded = rows.map((r) => (r.length < width ? [...Array<string>(width - r.length).fill(''), ...r] : r));
      out.push({ caption: (at >= 0 ? tail.slice(at) : tail.slice(-110)).trim(), rows: padded });
      before = '';
    } else {
      before += node.textContent ?? '';
    }
  });
  return out.filter((t) => t.rows.length >= 2 && t.rows.some((r) => r.length >= 3));
}

function confTone(c: number | null): Tone {
  if (c === null) return 'neutral';
  if (c >= 0.9) return 'good';
  if (c >= 0.7) return 'warn';
  return 'bad';
}
const digits = (s: string) => s.replace(/[^0-9]/g, '');
type PdfState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'shown'; url: string } | { kind: 'error'; message: string };

export function FilingPage() {
  const [search] = useSearchParams();
  const file = search.get('file') ?? '';
  const params = useMemo(() => ({ file_name: sql.string(file) }), [file]);
  const reg = useAnalyticsQuery('registry', {});
  const fields = useAnalyticsQuery('filing_fields', params);
  const parse = useAnalyticsQuery('filing_parse', params);
  const elements = useAnalyticsQuery('filing_elements', params);
  const outletPage = useAnalyticsQuery('filing_outlet_page', params);
  const [pdf, setPdf] = useState<PdfState>({ kind: 'idle' });

  useEffect(() => setPdf({ kind: 'idle' }), [file]);
  useEffect(
    () => () => {
      if (pdf.kind === 'shown') URL.revokeObjectURL(pdf.url);
    },
    [pdf],
  );
  // The filed PDF is fetched as the signed-in user's request and shown from memory; the app allows this one read by file name.
  const showPdf = async () => {
    setPdf({ kind: 'busy' });
    try {
      const r = await fetch(`/api/files/files/download?path=${encodeURIComponent(`fdd_pdf/${file}`)}`);
      if (!r.ok) throw new Error(r.status === 403 ? 'This document cannot be opened from here.' : `${r.status} ${r.statusText}`);
      const blob = new Blob([await r.arrayBuffer()], { type: 'application/pdf' });
      setPdf({ kind: 'shown', url: URL.createObjectURL(blob) });
    } catch (e) {
      setPdf({ kind: 'error', message: (e as Error).message });
    }
  };

  const row = reg.data?.find((r) => r.file_name === file);
  const p = parse.data?.[0];
  const byField = useMemo(() => new Map((fields.data ?? []).map((f) => [f.field, f])), [fields.data]);
  const tables = useMemo(() => (p?.item20_text ? parseTables(p.item20_text) : []), [p?.item20_text]);
  const isPdf = (p?.source_format ?? row?.source_format) === 'pdf';
  const tablePage = toNum(outletPage.data?.[0]?.outlet_table_page);
  const tableConfidence = toNum(outletPage.data?.[0]?.table_confidence);
  const secondModel = fields.data?.find((f) => f.second_reader_model)?.second_reader_model ?? 'a second model';
  const used = (k: string): string | null => {
    const v = row ? (row as Record<string, unknown>)[k] : null;
    return v === null || v === undefined || v === '' ? null : String(toNum(v) ?? v);
  };
  // the row of the parsed table that the accepted counts came from
  const isUsedRow = (cells: string[]) => {
    const want = [used('item20_year'), used('outlets_start'), used('outlets_end')];
    if (want.some((w) => w === null)) return false;
    const have = cells.map(digits);
    return want.every((w) => have.includes(w as string));
  };
  const differing = OUTLET_FIELDS.filter(([k]) => {
    const f = byField.get(k);
    return f && f.second_value !== null && f.value !== f.second_value;
  }).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <Link to="/registry" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Franchise registry
      </Link>
      <PageHeader
        title={row ? `${row.brand_name} · how this filing was read` : 'How this filing was read'}
        lead={
          <>
            <span className="font-medium text-foreground">From the filed document to checked facts, step by step.</span> What the parser returned, what each of the two readers extracted, and the passage
            behind every fact.
          </>
        }
        right={
          <div className="flex flex-wrap items-center gap-2">
            {isPdf ? (
              <Chip tone="neutral">
                <ScanText className="h-3.5 w-3.5" /> PDF · ai_parse_document
              </Chip>
            ) : (
              <Chip tone="neutral">
                <FileText className="h-3.5 w-3.5" /> Text filing
              </Chip>
            )}
            {row && <Status value={row.review_status} />}
          </div>
        }
      />
      {!file && <EmptyNote>Open a filing from the Franchise registry to see how it was read.</EmptyNote>}
      {file && reg.data && !row && <EmptyNote>This filing is not in the registry. Go back and choose one from the list.</EmptyNote>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>1 · Parsed</CardTitle>
            <CardDescription>{isPdf ? 'The filed PDF, read page by page by ai_parse_document.' : 'This filing arrived as text, so the parsing step was skipped.'}</CardDescription>
          </CardHeader>
          <CardContent>
            {parse.loading && <Skeleton className="h-16 w-full" />}
            {parse.error && <ErrorNote message={parse.error} />}
            {p && (
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Pages read</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{isPdf ? fmtInt(p.pages_parsed) : '–'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tables found</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{isPdf ? fmtInt(p.tables) : '–'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Characters</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{fmtInt(p.doc_chars)}</dd>
                </div>
              </dl>
            )}
            {p?.parse_error && p.parse_error !== 'null' && <ErrorNote message={p.parse_error} />}
            <Source>silver_fdd_text. Each filing is parsed once, when it lands.</Source>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2 · What the parser found</CardTitle>
            <CardDescription>Page elements by kind. Tables come back as rows and cells.</CardDescription>
          </CardHeader>
          <CardContent>
            {elements.loading && <Skeleton className="h-16 w-full" />}
            {elements.error && <ErrorNote message={elements.error} />}
            {elements.data && elements.data.length === 0 && <EmptyNote>No page elements: this filing was not parsed from a PDF.</EmptyNote>}
            {elements.data && elements.data.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {elements.data.map((e) => (
                  <Chip key={e.element_type} tone={e.element_type === 'table' ? 'good' : 'neutral'}>
                    {String(e.element_type).replace(/_/g, ' ')} · {fmtInt(e.elements)}
                  </Chip>
                ))}
              </div>
            )}
            <Source>silver_fdd_parsed, the raw output of ai_parse_document.</Source>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3 · Items located</CardTitle>
            <CardDescription>The sections a credit analyst needs, found by their official titles.</CardDescription>
          </CardHeader>
          <CardContent>
            {parse.loading && <Skeleton className="h-16 w-full" />}
            {p && (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                {ITEMS.map(([key, label]) => {
                  const chars = toNum((p as Record<string, unknown>)[key]);
                  return (
                    <li key={key} className="flex items-center gap-2">
                      {chars ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : <CircleAlert className="h-4 w-4 shrink-0 text-destructive" />}
                      <span>
                        {label}
                        <span className="block text-xs text-muted-foreground">{chars ? `${fmtInt(chars)} characters` : 'not found'}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <Source>silver_fdd_items.</Source>
          </CardContent>
        </Card>
      </div>

      {isPdf && file && (
        <Card>
          <CardHeader>
            <CardTitle>The filed document</CardTitle>
            <CardDescription>
              The PDF exactly as filed with the state regulator{tablePage ? `, opened at page ${fmtInt(tablePage)}, where the outlet tables start` : ''}. Compare it with what the parser returned below.
              {tableConfidence !== null && ` The parser's confidence in those tables: ${tableConfidence.toFixed(2)}.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pdf.kind !== 'shown' && (
              <Button variant="outline" onClick={() => void showPdf()} disabled={pdf.kind === 'busy'}>
                <FileText className="h-4 w-4" /> {pdf.kind === 'busy' ? 'Opening…' : 'Show the filed PDF'}
              </Button>
            )}
            {pdf.kind === 'error' && <ErrorNote message={pdf.message} />}
            {pdf.kind === 'shown' && <iframe title="The filed disclosure document" src={`${pdf.url}#page=${tablePage ?? 1}`} className="h-[72vh] w-full rounded-md border" />}
            <Source>The landing volume, fdd_pdf/{file}. The app can show one filed PDF by name; it cannot list or change the volume.</Source>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHeader>
            <CardTitle>{isPdf ? '4 · Item 20 as the parser returned it' : '4 · Item 20 as it arrived'}</CardTitle>
            <CardDescription>
              {isPdf
                ? 'The outlet tables from the filing, as structured rows. Long state-by-state tables are condensed to their header and total rows. The highlighted row is the one the accepted counts came from.'
                : 'The start of Item 20 as it arrived in the text filing.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 overflow-x-auto">
            {parse.loading && <Skeleton className="h-64 w-full" />}
            {p && tables.length === 0 && <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-md bg-muted/60 p-3 font-mono text-xs">{plain(p.item20_text).slice(0, 1800) || 'Item 20 was not found.'}</pre>}
            {tables.slice(0, 4).map((t, ti) => (
              <div key={`${t.caption}-${ti}`}>
                {t.caption && <div className="mb-1 text-xs font-medium text-muted-foreground">{t.caption}</div>}
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {t.rows.slice(0, 14).map((cells, ri) => {
                      const hit = ri > 0 && isUsedRow(cells);
                      return (
                        <tr key={`${ti}-${ri}`} className={`border-b ${hit ? 'bg-success/10 font-semibold' : ri < 2 && cells.every((c) => !/^\d/.test(c) || /column/i.test(c)) ? 'bg-muted/60 text-muted-foreground' : ''}`}>
                          {cells.map((c, ci) => (
                            <td key={`${ti}-${ri}-${ci}`} className="px-2 py-1 align-top tabular-nums">
                              {c}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {t.rows.length > 14 && <div className="mt-1 text-xs text-muted-foreground">{fmtInt(t.rows.length - 14)} more rows not shown.</div>}
              </div>
            ))}
            {tables.length > 4 && <div className="text-xs text-muted-foreground">{fmtInt(tables.length - 4)} more tables in this Item.</div>}
            <Source>silver_fdd_items.item20, the text both readers were given.</Source>
          </CardContent>
        </Card>

        <Card className="min-w-0 self-start lg:col-span-2">
          <CardHeader>
            <CardTitle>5 · Two readers, the same row</CardTitle>
            <CardDescription>
              ai_extract and {secondModel} each read the outlet counts on their own. {differing === 0 ? 'They agree on every count.' : `They differ on ${differing} ${differing === 1 ? 'count' : 'counts'}; the reading that adds up is used.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {fields.loading && <Skeleton className="h-64 w-full" />}
            {fields.error && <ErrorNote message={fields.error} />}
            {fields.data && fields.data.length > 0 && (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <Th>Count</Th>
                    <Th right>ai_extract</Th>
                    <Th right>Second reader</Th>
                    <Th right>Used</Th>
                  </tr>
                </thead>
                <tbody>
                  {OUTLET_FIELDS.map(([key, label]) => {
                    const f = byField.get(key);
                    const same = !!f && f.second_value !== null && f.value === f.second_value;
                    const noSecond = !f || f.second_value === null;
                    return (
                      <tr key={key} className="border-b last:border-0">
                        <td className="py-1.5 pr-2">
                          <span className="flex items-center gap-1.5">
                            {noSecond ? <span className="h-4 w-4 shrink-0" /> : same ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : <CircleAlert className="h-4 w-4 shrink-0 text-warning-foreground" />}
                            {label}
                          </span>
                        </td>
                        <td className={`py-1.5 pr-2 text-right tabular-nums ${!noSecond && !same ? 'text-muted-foreground line-through decoration-1' : ''}`}>{f?.value ?? '–'}</td>
                        <td className="py-1.5 pr-2 text-right tabular-nums">{f?.second_value ?? '–'}</td>
                        <td className="py-1.5 text-right font-semibold tabular-nums">{used(key) ?? '–'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {row && (
              <p className="mt-3 text-xs text-muted-foreground">
                <Status value={row.review_status} /> <span className="ml-1">{row.review_reasons}</span>
              </p>
            )}
            <Source>silver_fdd_facts, silver_fdd_second_reading and silver_franchise_registry.</Source>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>6 · Every other fact, its confidence and the passage behind it</CardTitle>
          <CardDescription>ai_extract returns a confidence score and a citation for each field. The passage shown is the cited span of the filing.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {fields.loading && <Skeleton className="h-64 w-full" />}
          {fields.data && fields.data.length === 0 && <EmptyNote>No extracted facts for this filing.</EmptyNote>}
          {fields.data && fields.data.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <Th>Fact</Th>
                  <Th>Value</Th>
                  <Th>Confidence</Th>
                  <Th>Cited passage</Th>
                </tr>
              </thead>
              <tbody>
                {OTHER_FIELDS.map(([key, label, kind]) => {
                  const f = byField.get(key);
                  const c = toNum(f?.confidence);
                  const passage = plain(f?.cited_text);
                  return (
                    <tr key={key} className="border-b align-top last:border-0">
                      <td className="py-2 pr-3 text-muted-foreground">{label}</td>
                      <td className="py-2 pr-3 font-medium">{show(f?.value, kind)}</td>
                      <td className="w-40 py-2 pr-3">{c === null ? <span className="text-xs text-muted-foreground">–</span> : <Meter value={c * 100} max={100} tone={confTone(c)} label={c.toFixed(2)} />}</td>
                      <td className="max-w-xl py-2 font-mono text-xs text-muted-foreground" title={passage}>
                        {passage ? `“${passage.slice(0, 190)}${passage.length > 190 ? '…' : ''}”` : '–'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <Source>silver_fdd_facts. These facts are context for the underwriter, not inputs to the default model.</Source>
        </CardContent>
      </Card>
    </div>
  );
}
