import { z } from "zod";

export const PermissionPresetSchema = z.enum([
  "read-only",
  "sandbox-auto",
  "ask-before-write",
  "full-auto",
  "turbo",
]);

export type PermissionPreset = z.infer<typeof PermissionPresetSchema>;

export const ExecutionStyleSchema = z.enum(["reuse-session", "fresh-context"]);

export type ExecutionStyle = z.infer<typeof ExecutionStyleSchema>;

export const SwarmWorkspaceModeSchema = z.enum(["inherit", "share", "branch"]);

export type SwarmWorkspaceMode = z.infer<typeof SwarmWorkspaceModeSchema>;

export const BotDefinitionSchema = z.object({
  id: z.string().min(1),
  handle: z
    .string()
    .regex(
      /^[a-z0-9][a-z0-9_-]{0,31}$/,
      "Handle must be lowercase alphanumeric, dash, or underscore",
    ),
  displayName: z.string().min(1),
  description: z.string().default(""),
  enabled: z.boolean().default(true),
  isPrimary: z.boolean().default(false),
  isBuiltinTemplate: z.boolean().default(false),
  defaultModel: z.string().min(1),
  fallbackModel: z.string().min(1).optional(),
  permissionPreset: PermissionPresetSchema.default("sandbox-auto"),
  executionStyle: ExecutionStyleSchema.default("reuse-session"),
  promptFile: z.string().optional(),
  skills: z.array(z.string()).default([]),
  defaultRepos: z.array(z.string()).default([]),
  swarmHints: z
    .object({
      workspace: SwarmWorkspaceModeSchema.default("inherit"),
    })
    .default({ workspace: "inherit" }),
});

export type BotDefinition = z.infer<typeof BotDefinitionSchema>;

export const BotRegistrySchema = z.object({
  version: z.literal(1).default(1),
  bots: z.array(BotDefinitionSchema).min(1),
});

export type BotRegistry = z.infer<typeof BotRegistrySchema>;

/**
 * Built-in opt-in Bot templates. Disabled by default; users explicitly enable/import them in the plugin UI.
 */
export const BUILTIN_BOT_TEMPLATES: readonly BotDefinition[] = [
  {
    id: "template-analyst",
    handle: "analyst",
    displayName: "Analyst Bot",
    description:
      "Clarifies requirements, inspects codebases in read-only mode, and enumerates edge cases.",
    enabled: false,
    isPrimary: false,
    isBuiltinTemplate: true,
    defaultModel: "gemini-4-neon-high",
    permissionPreset: "read-only",
    executionStyle: "reuse-session",
    skills: [],
    defaultRepos: [],
    swarmHints: { workspace: "inherit" },
  },
  {
    id: "template-architect",
    handle: "architect",
    displayName: "Architect Bot",
    description: "Authors and reviews RFCs, evaluates cross-repo impact, and drafts ADRs.",
    enabled: false,
    isPrimary: false,
    isBuiltinTemplate: true,
    defaultModel: "claude-opus-5-5-high",
    permissionPreset: "read-only",
    executionStyle: "reuse-session",
    skills: [],
    defaultRepos: [],
    swarmHints: { workspace: "inherit" },
  },
  {
    id: "template-coder",
    handle: "coder",
    displayName: "Coder Bot",
    description: "Implements tasks and verifies builds/tests in sandboxed or isolated worktrees.",
    enabled: false,
    isPrimary: false,
    isBuiltinTemplate: true,
    defaultModel: "gemini-pro-orchestrator-neon",
    permissionPreset: "sandbox-auto",
    executionStyle: "reuse-session",
    skills: [],
    defaultRepos: [],
    swarmHints: { workspace: "share" },
  },
  {
    id: "template-reviewer",
    handle: "reviewer",
    displayName: "Reviewer Bot",
    description: "Performs independent blank-context code and spec conformance reviews.",
    enabled: false,
    isPrimary: false,
    isBuiltinTemplate: true,
    defaultModel: "gemini-4-neon-xhigh",
    permissionPreset: "read-only",
    executionStyle: "fresh-context",
    skills: [],
    defaultRepos: [],
    swarmHints: { workspace: "inherit" },
  },
  {
    id: "template-doc",
    handle: "doc",
    displayName: "Doc Maintainer Bot",
    description: "Proposes diffs to evergreen docs and ADRs after milestones or completed tasks.",
    enabled: false,
    isPrimary: false,
    isBuiltinTemplate: true,
    defaultModel: "gemini-4-carbon-high",
    permissionPreset: "read-only",
    executionStyle: "reuse-session",
    skills: [],
    defaultRepos: [],
    swarmHints: { workspace: "inherit" },
  },
];

export interface ResolveBotModelInput {
  bot: Pick<BotDefinition, "id" | "defaultModel">;
  projectModelOverrides?: Record<string, string>;
  inlineOverride?: string;
}

/**
 * 3-tier model resolution: inline dispatch override > project override > bot defaultModel.
 */
export function resolveBotModel(input: ResolveBotModelInput): string {
  const inline = input.inlineOverride?.trim();
  if (inline) return inline;

  const projectOverride = input.projectModelOverrides?.[input.bot.id]?.trim();
  if (projectOverride) return projectOverride;

  return input.bot.defaultModel;
}

export const BotDispatchEntrySchema = z.object({
  id: z.string().min(1),
  handle: z.string().min(1),
  displayName: z.string().min(1),
  isPrimary: z.boolean(),
  resolvedModel: z.string().min(1),
  fallbackModel: z.string().min(1).optional(),
  permissionPreset: PermissionPresetSchema,
  executionStyle: ExecutionStyleSchema,
  promptFile: z.string().optional(),
  skills: z.array(z.string()),
  defaultRepos: z.array(z.string()),
  swarmWorkspace: SwarmWorkspaceModeSchema,
});

export type BotDispatchEntry = z.infer<typeof BotDispatchEntrySchema>;

export const BotDispatchManifestSchema = z.object({
  project: z.string().min(1),
  modelSelectionPolicy: z.object({
    source: z.literal("user_configured_in_bot_dashboard"),
    mandatory: z.literal(true),
    instruction: z.string().min(1),
  }),
  bots: z.array(BotDispatchEntrySchema),
});

export type BotDispatchManifest = z.infer<typeof BotDispatchManifestSchema>;
