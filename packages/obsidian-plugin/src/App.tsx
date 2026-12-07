import { BUILTIN_BOT_TEMPLATES } from "@bot-dashboard/core";

export interface BotDashboardAppProps {
  vaultName: string;
}

export function BotDashboardApp({ vaultName }: BotDashboardAppProps) {
  return (
    <div className="bot-dashboard-root">
      <h2>Bot Dashboard — {vaultName}</h2>
      <p>
        Available optional bot templates:{" "}
        {BUILTIN_BOT_TEMPLATES.map((b) => `@${b.handle}`).join(", ")}
      </p>
    </div>
  );
}
