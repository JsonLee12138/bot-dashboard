import { expect, test } from "vite-plus/test";
import {
  BUILTIN_BOT_TEMPLATES,
  BotDefinitionSchema,
  BotRegistrySchema,
  CommentEntrySchema,
  MilestoneSchema,
  ProjectSchema,
  RequirementSchema,
  TaskSchema,
  WebhookTargetSchema,
  resolveBotModel,
} from "../src/index.ts";

test("Bot templates are disabled by default and resolve 3-tier models", () => {
  expect(BUILTIN_BOT_TEMPLATES.length).toBeGreaterThanOrEqual(5);
  for (const tpl of BUILTIN_BOT_TEMPLATES) {
    expect(tpl.enabled).toBe(false);
    expect(tpl.isBuiltinTemplate).toBe(true);
    expect(() => BotDefinitionSchema.parse(tpl)).not.toThrow();
  }

  const coder = BUILTIN_BOT_TEMPLATES.find((b) => b.handle === "coder");
  expect(coder).toBeDefined();
  if (!coder) return;

  expect(resolveBotModel({ bot: coder })).toBe("gemini-pro-orchestrator-neon");
  expect(
    resolveBotModel({
      bot: coder,
      projectModelOverrides: { [coder.id]: "claude-sonnet-5-5-high" },
    }),
  ).toBe("claude-sonnet-5-5-high");
  expect(
    resolveBotModel({
      bot: coder,
      projectModelOverrides: { [coder.id]: "claude-sonnet-5-5-high" },
      inlineOverride: "claude-opus-5-5-high",
    }),
  ).toBe("claude-opus-5-5-high");
});

test("BotRegistry requires at least one bot (default primary bot)", () => {
  const registry = BotRegistrySchema.parse({
    version: 1,
    bots: [
      {
        id: "main",
        handle: "main",
        displayName: "Main Bot",
        isPrimary: true,
        defaultModel: "gemini-4-neon-high",
      },
    ],
  });
  expect(registry.bots).toHaveLength(1);
  expect(registry.bots[0]?.isPrimary).toBe(true);
  expect(registry.bots[0]?.promptFile).toBeUndefined();
});

test("CommentEntry enforces strict human vs bot attribution", () => {
  const humanComment = CommentEntrySchema.parse({
    id: "cmt_01",
    threadId: "thr_01",
    targetType: "task",
    targetId: "TSK-001",
    author: {
      kind: "human",
      id: "jsonlee",
      displayName: "Json Lee",
      transport: "obsidian",
    },
    body: "Please inspect edge cases before implementing.",
    createdAt: "2026-12-07T09:00:00Z",
  });
  expect(humanComment.author.kind).toBe("human");

  const botComment = CommentEntrySchema.parse({
    id: "cmt_02",
    threadId: "thr_01",
    targetType: "task",
    targetId: "TSK-001",
    author: {
      kind: "bot",
      botId: "fe-coder",
      displayName: "Frontend Coder",
      model: "claude-sonnet-5-5-high",
      transport: "mcp-swarm",
      swarmWorkerName: "fe-1",
    },
    body: "Implemented and verified unit tests.",
    createdAt: "2026-12-07T09:05:00Z",
  });
  expect(botComment.author.kind).toBe("bot");

  // Bot comment without model must fail validation
  expect(() =>
    CommentEntrySchema.parse({
      id: "cmt_bad",
      threadId: "thr_01",
      targetType: "task",
      targetId: "TSK-001",
      author: {
        kind: "bot",
        botId: "fe-coder",
        displayName: "Frontend Coder",
        transport: "mcp-swarm",
      },
      body: "Missing model",
      createdAt: "2026-12-07T09:05:00Z",
    }),
  ).toThrow();
});

test("4-tier hierarchy enforces requirement+milestone on standard tasks and allows standalone quick_task/bug", () => {
  const project = ProjectSchema.parse({
    id: "shop-core",
    name: "Shop Core",
    repos: [{ id: "api", name: "API", path: "/tmp/api" }],
  });
  expect(project.kanbanColumns).toContain("in_progress");

  const req = RequirementSchema.parse({
    id: "REQ-001",
    project: "shop-core",
    title: "Multi-currency checkout",
  });
  expect(req.worktree.enabled).toBe(false);

  const milestone = MilestoneSchema.parse({
    id: "M1",
    project: "shop-core",
    requirement: "REQ-001",
    title: "Schema & API",
  });
  expect(milestone.status).toBe("planned");

  expect(() =>
    TaskSchema.parse({
      type: "task",
      id: "TSK-001",
      project: "shop-core",
      title: "Orphan standard task",
    }),
  ).toThrow();

  const quickBug = TaskSchema.parse({
    type: "bug",
    id: "BUG-014",
    project: "shop-core",
    title: "Fix header overflow",
  });
  expect(quickBug.type).toBe("bug");
});

test("WebhookTarget validates URL and event subscriptions", () => {
  const target = WebhookTargetSchema.parse({
    id: "wh-feishu",
    name: "Team Feishu",
    provider: "feishu",
    url: "https://open.feishu.cn/open-apis/bot/v2/hook/example",
    events: ["approval.requested", "agent.need_input"],
  });
  expect(target.enabled).toBe(true);
});
