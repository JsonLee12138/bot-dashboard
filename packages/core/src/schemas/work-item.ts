import { z } from "zod";

export const WorkPrioritySchema = z.enum(["P0", "P1", "P2", "P3"]);

export type WorkPriority = z.infer<typeof WorkPrioritySchema>;

export const DocVersionRefSchema = z.object({
  path: z.string().min(1),
  commitHash: z.string().min(4).optional(),
});

export type DocVersionRef = z.infer<typeof DocVersionRefSchema>;

export const RequirementWorktreeSchema = z.object({
  enabled: z.boolean().default(false),
  branch: z.string().optional(),
  pathsByRepo: z.record(z.string(), z.string()).default({}),
});

export type RequirementWorktree = z.infer<typeof RequirementWorktreeSchema>;

export const RequirementSchema = z.object({
  type: z.literal("requirement").default("requirement"),
  id: z.string().min(1),
  project: z.string().min(1),
  title: z.string().min(1),
  status: z.enum(["draft", "in_review", "active", "completed", "cancelled"]).default("draft"),
  priority: WorkPrioritySchema.default("P1"),
  worktree: RequirementWorktreeSchema.default({ enabled: false, pathsByRepo: {} }),
  docRefs: z.array(DocVersionRefSchema).default([]),
});

export type Requirement = z.infer<typeof RequirementSchema>;

export const MilestoneSchema = z.object({
  type: z.literal("milestone").default("milestone"),
  id: z.string().min(1),
  project: z.string().min(1),
  requirement: z.string().min(1),
  title: z.string().min(1),
  status: z.enum(["planned", "in_progress", "ready_for_review", "completed"]).default("planned"),
  order: z.number().int().nonnegative().default(0),
  dependsOn: z.array(z.string()).default([]),
  dodChecklist: z
    .array(
      z.object({
        label: z.string().min(1),
        checked: z.boolean().default(false),
      }),
    )
    .default([]),
});

export type Milestone = z.infer<typeof MilestoneSchema>;

export const TaskSchema = z
  .object({
    type: z.enum(["task", "quick_task", "bug"]).default("task"),
    id: z.string().min(1),
    project: z.string().min(1),
    requirement: z.string().optional(),
    milestone: z.string().optional(),
    title: z.string().min(1),
    status: z.string().min(1).default("todo"),
    priority: WorkPrioritySchema.default("P1"),
    targetRepos: z.array(z.string()).default([]),
    docRefs: z.array(DocVersionRefSchema).default([]),
  })
  .refine(
    (item) => {
      if (item.type === "task") {
        return Boolean(item.requirement && item.milestone);
      }
      return true;
    },
    {
      message:
        "Standard tasks must belong to both a requirement and a milestone; use quick_task or bug for standalone items.",
    },
  );

export type Task = z.infer<typeof TaskSchema>;
