import { GenieChat } from '@databricks/appkit-ui/react';

const STARTERS = [
  'Which 10 brands with at least 30 resolved loans have the highest charge-off rate?',
  'How many pending loans are in each risk band and what is the total approved amount per band?',
  'Which brands have a High FDD risk tier, and what are the reasons?',
];

export function GeniePage() {
  return (
    <div className="space-y-4 w-full max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Ask Genie</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Ask about the franchise book in plain language. Genie writes SQL over the governed gold tables as you, so you only get the regions you are entitled to. Open the SQL under any answer to check it.
        </p>
        <ul className="text-sm text-muted-foreground mt-2 list-disc ml-5">
          {STARTERS.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </div>
      <div className="h-[min(640px,70vh)] border rounded-lg overflow-hidden">
        <GenieChat alias="default" />
      </div>
    </div>
  );
}
