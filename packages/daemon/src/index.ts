import { z } from "zod";
import { WebhookTargetSchema } from "@bot-dashboard/core";

export const DaemonConfigSchema = z.object({
  vaultPath: z.string().min(1),
  projectsRoot: z.string().default("Projects"),
  socketPath: z.string().min(1),
  warmAcpIdleTtlMs: z
    .number()
    .int()
    .positive()
    .default(30 * 60 * 1000),
  webhooks: z.array(WebhookTargetSchema).default([]),
});

export type DaemonConfig = z.infer<typeof DaemonConfigSchema>;

export interface DaemonRuntimeHandle {
  config: DaemonConfig;
  status: "initialized" | "running" | "stopped";
}

/**
 * Bootstrap descriptor for pm-daemon (HTTP+WS server, QMD Manager, Warm ACP Pool, MCP Server, Webhook Bus).
 */
export function createDaemonDescriptor(rawConfig: DaemonConfig): DaemonRuntimeHandle {
  const config = DaemonConfigSchema.parse(rawConfig);
  return {
    config,
    status: "initialized",
  };
}
