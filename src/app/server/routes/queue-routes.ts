// Underwriting queue API over Lakebase. The pipeline owns score columns; people own decision, assignee and notes.
import { z } from 'zod';
import type { Application, Request } from 'express';

interface AppKitWithLakebase {
  lakebase: { query(text: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> };
  server: { extend(fn: (app: Application) => void): void };
}

const DECISIONS = ['PENDING_REVIEW', 'APPROVED_TO_FUND', 'DECLINED', 'RESTRUCTURE'] as const;
const DecisionBody = z.object({ decision: z.enum(DECISIONS), notes: z.string().max(2000).optional() });
const TIERS = ['High', 'Medium', 'Low', 'No FDD on file'] as const;
const ListQuery = z.object({
  band: z.enum(['High', 'Medium', 'Low']).optional(),
  decision: z.enum(DECISIONS).optional(),
  tier: z.enum(TIERS).optional(),
  brand: z.string().trim().min(1).max(60).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
// One WHERE for the page of rows and for its totals, so the count shown always matches the filters.
const LIST_WHERE = `WHERE ($1::text IS NULL OR risk_band = $1) AND ($2::text IS NULL OR decision = $2)
  AND ($3::text IS NULL OR coalesce(fdd_risk_tier, 'No FDD on file') = $3)
  AND ($4::text IS NULL OR brand_name ILIKE '%' || $4::text || '%')`;

function userOf(req: Request): string {
  const email = req.headers['x-forwarded-email'];
  return typeof email === 'string' && email.length > 0 ? email : 'unknown-user';
}

const COLS = `loan_id, brand_name, region, project_state, approval_date, gross_approval, default_probability, risk_band,
  reason_1, reason_2, reason_3, fdd_risk_tier, fdd_risk_reasons, model_version, refreshed_at,
  decision, assigned_to, notes, decided_by, decided_at`;

export function setupQueueRoutes(appkit: AppKitWithLakebase) {
  appkit.server.extend((app) => {
    app.get('/api/queue/summary', async (_req, res) => {
      try {
        const { rows } = await appkit.lakebase.query(
          `SELECT risk_band, decision, coalesce(fdd_risk_tier, 'No FDD on file') AS fdd_risk_tier,
                  count(*)::int AS loans, coalesce(sum(gross_approval), 0)::float8 AS amount
           FROM underwriting.queue GROUP BY 1, 2, 3`,
        );
        res.json(rows);
      } catch (err) {
        console.error('queue summary failed:', (err as Error).message);
        res.status(500).json({ error: 'Could not read the underwriting queue' });
      }
    });

    app.get('/api/queue', async (req, res) => {
      const parsed = ListQuery.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid filter' });
        return;
      }
      const { band, decision, tier, brand, limit } = parsed.data;
      const filters = [band ?? null, decision ?? null, tier ?? null, brand ?? null];
      try {
        const [list, totals] = await Promise.all([
          appkit.lakebase.query(
            `SELECT ${COLS} FROM underwriting.queue ${LIST_WHERE}
             ORDER BY default_probability DESC, gross_approval DESC LIMIT $5`,
            [...filters, limit],
          ),
          appkit.lakebase.query(
            `SELECT count(*)::int AS total, coalesce(sum(gross_approval), 0)::float8 AS amount FROM underwriting.queue ${LIST_WHERE}`,
            filters,
          ),
        ]);
        res.json({ rows: list.rows, total: totals.rows[0]?.total ?? 0, amount: totals.rows[0]?.amount ?? 0 });
      } catch (err) {
        console.error('queue list failed:', (err as Error).message);
        res.status(500).json({ error: 'Could not read the underwriting queue' });
      }
    });

    app.get('/api/queue/:loanId', async (req, res) => {
      try {
        const loan = await appkit.lakebase.query(`SELECT ${COLS} FROM underwriting.queue WHERE loan_id = $1`, [req.params.loanId]);
        if (loan.rows.length === 0) {
          res.status(404).json({ error: 'Loan not found' });
          return;
        }
        const history = await appkit.lakebase.query(
          `SELECT event, detail, changed_by, changed_at FROM underwriting.queue_history
           WHERE loan_id = $1 ORDER BY changed_at DESC, id DESC LIMIT 50`,
          [req.params.loanId],
        );
        res.json({ loan: loan.rows[0], history: history.rows });
      } catch (err) {
        console.error('queue detail failed:', (err as Error).message);
        res.status(500).json({ error: 'Could not read the loan' });
      }
    });

    app.post('/api/queue/:loanId/decision', async (req, res) => {
      const parsed = DecisionBody.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'decision must be one of ' + DECISIONS.join(', ') });
        return;
      }
      const user = userOf(req);
      const { decision, notes } = parsed.data;
      try {
        // one statement: update only human-owned columns and write the history row.
        // Reopening (back to PENDING_REVIEW) clears who decided and when; the history keeps the trail.
        const { rows } = await appkit.lakebase.query(
          `WITH prev AS (SELECT decision FROM underwriting.queue WHERE loan_id = $1),
           up AS (
             UPDATE underwriting.queue
             SET decision = $2, notes = $3, assigned_to = coalesce(assigned_to, $4),
                 decided_by = CASE WHEN $2::text = 'PENDING_REVIEW' THEN NULL ELSE $4::text END,
                 decided_at = CASE WHEN $2::text = 'PENDING_REVIEW' THEN NULL ELSE now() END
             WHERE loan_id = $1 RETURNING loan_id, decision
           ),
           hist AS (
             INSERT INTO underwriting.queue_history (loan_id, event, detail, changed_by)
             SELECT up.loan_id, 'DECISION', (SELECT decision FROM prev) || ' -> ' || up.decision ||
                    CASE WHEN $3::text IS NOT NULL AND $3::text <> '' THEN ' | ' || $3::text ELSE '' END, $4
             FROM up RETURNING id
           )
           SELECT (SELECT count(*) FROM up)::int AS updated, (SELECT count(*) FROM hist)::int AS history_rows`,
          [req.params.loanId, decision, notes ?? null, user],
        );
        if (!rows[0] || rows[0].updated !== 1) {
          res.status(404).json({ error: 'Loan not found' });
          return;
        }
        res.json({ ok: true, decided_by: user });
      } catch (err) {
        console.error('decision failed:', (err as Error).message);
        res.status(500).json({ error: 'Could not save the decision' });
      }
    });
  });
}
