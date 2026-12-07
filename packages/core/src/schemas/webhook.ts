import { z } from "zod";

export const WebhookProviderSchema = z.enum([
  "feishu",
  "dingtalk",
  "wecom",
  "slack",
  "discord",
  "custom",
]);

export type WebhookProvider = z.infer<typeof WebhookProviderSchema>;

export const WebhookEventTypeSchema = z.enum([
  "approval.requested",
  "agent.need_input",
  "proposal.created",
  "agent.completed",
  "agent.failed",
  "milestone.ready",
]);

export type WebhookEventType = z.infer<typeof WebhookEventTypeSchema>;

export const WebhookTargetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  provider: WebhookProviderSchema,
  url: z.url(),
  enabled: z.boolean().default(true),
  events: z.array(WebhookEventTypeSchema).min(1),
  secret: z.string().optional(),
});

export type WebhookTarget = z.infer<typeof WebhookTargetSchema>;
