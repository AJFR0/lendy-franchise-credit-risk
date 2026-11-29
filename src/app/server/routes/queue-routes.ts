// Underwriting queue API over Lakebase. The pipeline owns score columns; people own decision, assignee and notes.
import { z } from 'zod';
import type { Application, Request } from 'express';

interface AppKitWithLakebase {
  lakebase: { query(text: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> };
  server: { extend(fn: (app: Application) => void): void };
}

const DECISIONS = ['PENDING_REVIEW', 'APPROVED_TO_FUND', 'DECLINED', 'RESTRUCTURE'] as const;
const DecisionBody = z.object({ decision: z.enum(DECISIONS), notes: z.string().max(2000).optional() });
const ListQuery = z.object({
  band: z.enum(['High', 'Medium', 'Low']).optional(),
  decision: z.enum(DECISIONS).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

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
          `SELECT risk_band, decision, count(*)::int AS loans, coalesce(sum(gross_approval), 0)::float8 AS amount
           FROM underwriting.queue GROUP BY 1, 2`,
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
      const { band, decision, limit } = parsed.data;
      try {
        const { rows } = await appkit.lakebase.query(
          `SELECT ${COLS} FROM underwriting.queue
           WHERE ($1::text IS NULL OR risk_band = $1) AND ($2::text IS NULL OR decision = $2)
           ORDER BY default_probability DESC, gross_approval DESC LIMIT $3`,
          [band ?? null, decision ?? null, limit],
        );
        res.json(rows);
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
        // one statement: update only human-owned columns and write the history row
        const { rows } = await appkit.lakebase.query(
          `WITH prev AS (SELECT decision FROM underwriting.queue WHERE loan_id = $1),
           up AS (
             UPDATE underwriting.queue
             SET decision = $2, notes = $3, assigned_to = coalesce(assigned_to, $4), decided_by = $4, decided_at = now()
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
