import { useState } from 'react';
import { Button, Card, CardContent, GenieChat } from '@databricks/appkit-ui/react';
import { Check, Copy, ShieldCheck, Sparkles } from 'lucide-react';
import { Chip, PageHeader } from '../../components/ui-bits';
import { useMe } from '../../lib/useMe';

const STARTERS = [
  'Which 10 brands with at least 30 resolved loans have the highest charge-off rate?',
  'How many pending loans are in each risk band and what is the total approved amount per band?',
  'Which brands have a High FDD risk tier, and what are the reasons?',
  'How many pending High-risk loans have a decision recorded, by decision?',
  'Which 5 brands lost the largest share of franchised outlets in their latest disclosure document?',
  'Did every loan file reconcile with its control totals?',
];

export function GeniePage() {
  const me = useMe();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (q: string) => {
    try {
      await navigator.clipboard.writeText(q);
      setCopied(q);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Ask Genie"
        lead="Ask about the franchise book in plain language. Genie writes the SQL, runs it as you, and shows its work."
        right={<Chip tone="neutral">Asking as {me?.email ?? 'the signed-in user'}</Chip>}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-2 lg:col-span-2">
          <div className="h-[min(680px,72vh)] overflow-hidden rounded-lg border bg-card">
            <GenieChat alias="default" placeholder="Ask about charge-offs, brands, the queue or data quality…" />
          </div>
          <p className="text-xs text-muted-foreground">AI-generated from governed data by Genie. Open “SQL Query” under an answer and check it before you rely on the result.</p>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-2 pt-5 text-sm">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <Sparkles className="h-4 w-4 text-muted-foreground" /> Questions to start with
              </div>
              <ul className="space-y-1.5">
                {STARTERS.map((q) => (
                  <li key={q} className="flex items-start gap-2 rounded-md border p-2">
                    <span className="flex-1">{q}</span>
                    <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => void copy(q)} aria-label={`Copy question: ${q}`}>
                      {copied === q ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">Copy a question and paste it into the chat.</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 pt-5 text-sm">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-success" /> What governs the answers
              </div>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                <li>Queries run with your own permissions: you only get the regions you are entitled to, and borrower location stays masked unless you are cleared for it.</li>
                <li>Genie reads the governed gold tables only: loan scores, brand risk profiles, portfolio totals, decisions and load reconciliation.</li>
                <li>Charge-off rate always means charged-off loans divided by resolved loans. Model accuracy is only reported on held-out years.</li>
                <li>If Genie cannot answer from these tables it says so instead of guessing.</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
