import { z } from "zod";
import { PermissionPresetSchema } from "./bot.ts";

export const ProjectRepoSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  path: z.string().min(1),
  defaultBranch: z.string().min(1).default("main"),
});

export type ProjectRepo = z.infer<typeof ProjectRepoSchema>;

export const ProjectSchema = z.object({
  type: z.literal("project").default("project"),
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, "Project slug must be lowercase kebab-case"),
  name: z.string().min(1),
  status: z.enum(["active", "paused", "archived"]).default("active"),
  repos: z.array(ProjectRepoSchema).default([]),
  permissionPreset: PermissionPresetSchema.default("sandbox-auto"),
  modelOverrides: z.record(z.string(), z.string()).default({}),
  kanbanColumns: z
    .array(z.string().min(1))
    .min(2)
    .default(["backlog", "todo", "in_progress", "in_review", "done"]),
});

export type Project = z.infer<typeof ProjectSchema>;
