<h1 align="center">bot-dashboard</h1>

<p align="center">
  <b>English</b> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <strong>AI-Native Obsidian Project Management &amp; Multi-Agent Orchestration Hub for Google Antigravity (AGY)</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-19-61DAFB.svg" alt="React 19" />
  <img src="https://img.shields.io/badge/Zod-v4-3E67B1.svg" alt="Zod v4" />
  <img src="https://img.shields.io/badge/Vite+-Monorepo-646CFF.svg" alt="Vite+" />
  <img src="https://img.shields.io/badge/AGY-ACP%20%7C%20MCP%20%7C%20Swarm%20%7C%20Teamwork-8A2BE2.svg" alt="Google Antigravity" />
</p>

**`bot-dashboard`** turns your **Obsidian Vault** into an engineering command center decoupled from individual code repositories — combining **versioned project documentation (`obsidian-git` + `qmd`)**, an **enterprise 4-tier delivery hierarchy (`Project → Requirement → Milestone → Task`)**, **fully customizable multi-model Bots**, and **dual-channel Google Antigravity (`agy`) execution** via **MCP**, **Warm ACP**, **Swarm**, and **Teamwork**.

---

## Why `bot-dashboard`?

- **Docs Decoupled from Code Repositories**: Multi-repo initiatives need one shared source of truth (`PRODUCT.md`, `ARCHITECTURE.md`, `DESIGN.md`, `ENGINEERING.md`, `ADRs`), versioned via `obsidian-git` and semantically indexed via `qmd` (`docs` vs `work` collections).
- **Enterprise 4-Tier Hierarchy + Quick Bypass**: `Project → Requirement → Milestone → Task`, plus standalone `Quick Task / Bug` cards so small fixes have zero ceremony.
- **Dual-Channel AGY Orchestration (Zero Cold-Start Token Burn)**:
  - **Channel A (AGY App/CLI)**: Use `/pm` or `/pm-<project>` inside a warm AGY conversation to query `qmd` docs, load your custom Bots via `pm_list_bots`, and dispatch parallel workers via native `/swarm` (per-worker model selection) or `/teamwork`.
  - **Channel B (Obsidian Dashboard)**: Trigger `@bot` or parallel dispatch directly from Kanban & comment threads through a **Project-scoped Warm ACP Coordinator** (`session/resume` + `session/fork` + native `/swarm`/`/teamwork`).
- **Customizable Bots Without Forced Prompts**: Starts with **1 Primary Bot** (empty prompt by default) plus a **disabled-by-default preset template gallery** (`@analyst`, `@architect`, `@coder`, `@reviewer`, `@doc`). Manage Bots, models, permissions, skills, and target repos visually in Obsidian.
- **Strict Human & Bot Attribution**: Every comment in append-only `.pm/threads/*.jsonl` records exact authorship — Human vs Bot (`botId`, `displayName`, `model`, `transport`, `swarmWorkerName`, `conversationId`).
- **Anti-Spam Approvals & Webhooks**: Ephemeral ACP tool permissions stay in a **Floating Approval Bar & Pending Drawer** (never polluting task comments), with webhook alerts for **Feishu, DingTalk, WeCom, Slack, Discord, and custom HTTP**.

---

## Architecture

```text
Obsidian Vault (Single Source of Truth: Markdown + Frontmatter + .pm/bots.json + .pm/threads/*.jsonl)
        ▲
        │ File Watch + Debounced qmd + Atomic JSONL
        ▼
pm-daemon (Local Node Sidecar — isolates native modules & keeps long jobs alive)
   ├── Channel A: AGY App / CLI ──► Unified MCP Server + /swarm + /teamwork + /pm link
   └── Channel B: Obsidian UI   ──► Warm ACP Pool + session/fork + /swarm + /teamwork
```

See the verified empirical research and full specification:

- **[Empirical Research Report: AGY ACP, Swarm & Teamwork](docs/RESEARCH-AGY-ACP-SWARM.md)**
- **[Product Requirements Document (PRD)](docs/PRD.md)**

---

## Monorepo Packages

Built with **Vite+ (`vp`)**, **pnpm workspaces**, **TypeScript**, **React 19**, and **Zod v4**:

| Package                                                | Description                                                                                                                                            |
| :----------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`packages/core`](packages/core)                       | Zod v4 domain schemas (`Project`, `Requirement`, `Milestone`, `Task`, `Bot`, `Comment`, `Webhook`), 3-tier model resolution, and Vault data contracts. |
| [`packages/daemon`](packages/daemon)                   | Local Node sidecar (`pm-daemon`) managing `qmd` indexing, Warm ACP Pool, MCP server, on-demand Requirement Worktrees, and Webhooks.                    |
| [`packages/obsidian-plugin`](packages/obsidian-plugin) | Thin React 19 + TypeScript Obsidian plugin (Kanban, Project Hub, Requirement Workbench, Bot Manager, CM6 inline annotations, Approvals Drawer).        |
| [`packages/agy-plugin`](packages/agy-plugin)           | AGY Companion Plugin (`mcp_config.json`, `/pm`, auto-synced `/pm-<slug>`, and `/pm link`).                                                             |

---

## Development

```bash
# Install workspace dependencies
vp install

# Format, lint, and typecheck across the monorepo
vp check

# Run unit tests
vp run -r test

# Build all packages
vp run -r build
```

---

## License

[MIT](LICENSE) © 2026 Json Lee
