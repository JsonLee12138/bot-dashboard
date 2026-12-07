import { z } from "zod";

export const CommentTargetTypeSchema = z.enum(["doc", "requirement", "milestone", "task"]);

export type CommentTargetType = z.infer<typeof CommentTargetTypeSchema>;

export const CommentTransportSchema = z.enum([
  "obsidian",
  "acp",
  "mcp-swarm",
  "mcp-teamwork",
  "mcp-session",
]);

export type CommentTransport = z.infer<typeof CommentTransportSchema>;

export const HumanAuthorSchema = z.object({
  kind: z.literal("human"),
  id: z.string().min(1),
  displayName: z.string().min(1),
  transport: z.enum(["obsidian", "mcp-session"]).default("obsidian"),
});

export const BotAuthorSchema = z.object({
  kind: z.literal("bot"),
  botId: z.string().min(1),
  displayName: z.string().min(1),
  model: z.string().min(1),
  transport: CommentTransportSchema,
  swarmWorkerName: z.string().optional(),
  conversationId: z.string().optional(),
  acpSessionId: z.string().optional(),
});

export const CommentAuthorSchema = z.discriminatedUnion("kind", [
  HumanAuthorSchema,
  BotAuthorSchema,
]);

export type CommentAuthor = z.infer<typeof CommentAuthorSchema>;

export const DocTextAnchorSchema = z.object({
  quote: z.string().min(1),
  prefix: z.string().default(""),
  suffix: z.string().default(""),
  heading: z.string().optional(),
});

export type DocTextAnchor = z.infer<typeof DocTextAnchorSchema>;

export const CommentKindSchema = z.enum([
  "message",
  "proposal_doc",
  "proposal_tasks",
  "agent_question",
  "link_sync",
]);

export type CommentKind = z.infer<typeof CommentKindSchema>;

export const CommentEntrySchema = z.object({
  id: z.string().min(1),
  threadId: z.string().min(1),
  targetType: CommentTargetTypeSchema,
  targetId: z.string().min(1),
  anchor: DocTextAnchorSchema.optional(),
  author: CommentAuthorSchema,
  mentions: z.array(z.string()).default([]),
  kind: CommentKindSchema.default("message"),
  body: z.string().min(1),
  payload: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.iso.datetime(),
});

export type CommentEntry = z.infer<typeof CommentEntrySchema>;
