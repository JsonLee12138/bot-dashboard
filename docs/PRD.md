# Product Requirements Document (PRD): `bot-dashboard`

> **Status**: Draft v1.0 (Full Unified Scope)  
> **Repository**: `JsonLee12138/bot-dashboard` (MIT)  
> **Tech Stack**: Vite+ (`vp`) Monorepo · TypeScript · React 19 · Zod v4 · Obsidian Desktop Plugin · Local Node Daemon (`pm-daemon`) · `qmd` · Google Antigravity (`agy` MCP / ACP / Swarm / Teamwork)

---

## 1. Vision, Problem Statement & Non-Goals

### 1.1 Vision

Build a **project-centric, human-AI collaborative engineering workspace** inside Obsidian, powered by **versioned project documentation (`obsidian-git` + `qmd`)**, an **enterprise 4-tier delivery hierarchy**, **customizable multi-model Bots**, and **dual-channel Google Antigravity (`agy`) orchestration** (AGY Hot Session + `/swarm`/`/teamwork`, and Obsidian Warm ACP + MCP).

### 1.2 Problems Solved

1. **Prompt harnesses are brittle; chat UIs are ephemeral**: Long-lived engineering requires versioned specs, decisions, milestones, and persistent discussions decoupled from individual code repositories.
2. **Code-coupled docs break multi-repo projects**: A product initiative spans backend, frontend, mobile, and infra repos; project truth belongs in an independent knowledge space, not buried inside one repo's `docs/` folder.
3. **Flat issue trackers lack delivery structure**: Pure Issue lists (like Linear) blur multi-milestone delivery phases and cross-repo coordination.
4. **Cold-starting ACP per task burns tokens**: Each cold `agy acp` session pays ~21k input tokens before doing real work (`docs/RESEARCH-AGY-ACP-SWARM.md`).
5. **Unattributed AI comments & rigid bot presets**: Teams need to know _which human_ or _which Bot + model + transport_ made every comment, without forcing opinionated built-in PM prompts.

### 1.3 Non-Goals

- Replacing Git for code or replacing Obsidian's native Markdown editor / `obsidian-git` plugin.
- Running heavy native binaries (`sqlite`, vector inference, long-lived agent subprocesses) inside Obsidian's Electron renderer process.
- Supporting non-AGY agent runtimes in v1 (architecture stays protocol-clean via MCP + ACP, scoped to AGY).

---

## 2. Dual-Channel Orchestration Architecture (Unified Core)

Both channels operate simultaneously against the **same Vault truth, Bot Registry, `qmd` index, and `pm-daemon` MCP server**:

```text
Obsidian Vault (Single Source of Truth)
   ▲  File Watch + Debounced QMD + Append-Only JSONL Threads
   │
pm-daemon (Transparent Auto-Start Local Node Sidecar)
   ├── Channel A: AGY App / CLI Hot Session ──► MCP (pm_*) + /swarm + /teamwork
   └── Channel B: Obsidian Dashboard UI     ──► Warm ACP Pool + MCP + /swarm + /teamwork (+ multi-ACP fallback)
```

### Channel A: AGY App / CLI (`MCP + /swarm + /teamwork`)

- Triggered directly in an active AGY conversation via `/pm` or auto-synced per-project `/pm-<slug>`.
- Agent reads evergreen docs via `pm_search_docs` (`qmd`), reads the user's Bot setup via `pm_list_bots(project)`, and dispatches parallel work using AGY native `/swarm` (passing each Bot's configured `model` and `workspace: "share"`) or `/teamwork` for multi-milestone adversarial verification.
- Workers and independent sessions report back via `pm_add_comment` and `/pm link`.

### Channel B: Obsidian Dashboard (`Warm ACP + MCP + Native Swarm/Teamwork`)

- Triggered from Kanban cards, Requirement workbenches, or comment threads (`@bot`).
- `pm-daemon` maintains a **Project-scoped Warm ACP Coordinator Session** (`session/resume` with configurable idle TTL, avoiding 21k-token cold starts).
- **Runtime Capability Detection**: On `session/new`, `pm-daemon` inspects `available_commands_update`:
  - **Primary Path (`swarm` / `teamwork` available — verified on `agy 1.5.25`)**: Requirement/Kanban parallel dispatch sends `/swarm` or `/teamwork` into the Project Warm ACP Coordinator, which calls `pm_list_bots` and orchestrates Workers that write attributed comments back via MCP.
  - **Single-Bot Path**: Mentioning `@bot` reuses `(thread × bot)` warm session or `session/fork` from the project coordinator (except Bots with `executionStyle: "fresh-context"`, which always start with a blank context).
  - **Defensive Fallback**: If an environment/tier disables `/swarm` or `/teamwork`, `pm-daemon` transparently orchestrates parallel `agy acp --process-per-session` workers per Bot.

---

## 3. Enterprise 4-Tier Domain Model & Knowledge Layer

Single Obsidian Vault with a configurable root folder (default `Projects/`):

```text
<Vault>/Projects/<project-slug>/
├── project.md                       # Multi-repo paths, modelOverrides, permissionPreset, kanbanColumns
├── docs/                            # [L1 Evergreen Docs] -> qmd collection pm:<slug>:docs
│   ├── PRODUCT.md                   # Purpose, audience, Non-Goals, Glossary
│   ├── ARCHITECTURE.md              # Multi-repo map, domain model, non-negotiable invariants
│   ├── DESIGN.md                    # Interaction rules & Design Tokens (optional)
│   ├── ENGINEERING.md               # Cross-repo contracts, quality gates, release baseline
│   ├── adrs/                        # Append-only Architecture Decision Records
│   └── runbooks/                    # Operational runbooks & postmortems
├── requirements/                    # [L2 Requirements]
│   └── REQ-001-<slug>/
│       ├── requirement.md           # Scope, status, optional Requirement-level Worktree state
│       ├── prd.md / rfc.md          # Initiative-scoped specs & trade-offs
│       ├── milestones/              # [L3 Milestones] First-class grouped deliverables & DoD
│       │   └── M1-xxx.md
│       └── tasks/                   # [L4 Tasks] Atomic Kanban cards
│           └── TSK-001.md
├── tasks/                           # [Bypass] Standalone Quick Tasks & Bugs (no forced REQ/M)
└── .pm/
    ├── bots.json + bots/*.md        # Custom Bot Registry & optional user prompts
    ├── threads/*.jsonl              # Append-only attributed comments & doc text anchors
    └── sessions.json + worktrees.json
```

### 3.1 Versioning, `qmd`, and On-Demand Worktrees

- **Document Versioning**: Handled natively by Obsidian's `obsidian-git` plugin. `Requirement` and `Task` frontmatter record `docRefs` with commit hashes (`docs/ARCHITECTURE.md@a1b2c3d`) so stale tasks are flagged when upstream evergreen docs advance.
- **Dual-Collection `qmd` Indexing**:
  - `pm:<slug>:docs` indexes `docs/**/*.md` (high-priority project truth).
  - `pm:<slug>:work` indexes `requirements/**/*.md` and `tasks/**/*.md` (initiative history & active specs).
  - `.pm/threads/*.jsonl` is excluded from `qmd` by default to prevent chat noise; high-value decisions are promoted into `docs/` or `adrs/` via one-click promotion.
- **Requirement-Level On-Demand Worktrees**: Single active initiatives default to Local checkout mode. When multiple Requirements run concurrently in the same repo, users toggle a **Requirement-level Worktree** (`feat/<req-id>`), shared by all Tasks within that Requirement (or further isolated via Swarm `workspace: "share"`).

---

## 4. Bot Management & 3-Tier Model Routing

### 4.1 Zero Forced Built-in Prompts

- **Out-of-the-box**: Only **1 Primary Bot** (`@main`) is enabled, with an **empty system prompt** and user-configurable name/model.
- **Disabled Preset Template Library**: 5 opt-in templates (`@analyst`, `@architect`, `@coder`, `@reviewer`, `@doc`) ship **disabled** in the Bot Gallery. Users can one-click import, rename, assign models/skills/repos, edit optional `.pm/bots/<id>.md` prompts, or delete any non-primary Bot inside the Obsidian plugin UI.

### 4.2 Bot Schema, 3-Tier Model Resolution & Swarm Override Contract (`zod@4`)

- Dynamically populated from `agy models` (supporting single reasoning models, thinking tiers, and AGY Orchestrator dispatch models such as `gemini-pro-orchestrator-neon`), plus an optional `fallbackModel` for quota exhaustion.
- **Resolution order**: `Inline Dispatch/Comment Override` > `Project modelOverrides[botId]` > `Bot defaultModel`.
- **3-Layer Swarm Model Override Contract** (counters `native_swarm/SKILL.md`'s default same-model rule):
  1. **MCP Contract (`pm_list_bots`)**: Returns `BotDispatchManifest` with `modelSelectionPolicy` (`source: "user_configured_in_bot_dashboard"`, `mandatory: true`) and pre-resolved `resolvedModel` + `fallbackModel` per Bot.
  2. **Explicit Dispatch Prompt**: Both Obsidian Warm ACP triggers and `/pm` Skill explicitly instruct Swarm Coordinator to pass `model=<resolvedModel>` in every `swarm add` call.
  3. **Runtime Audit & Truthful Fallback**: Warm ACP `tool_call` stream verifies `swarm add` arguments and triggers `swarm(action="model")` correction if mismatched; if quota exhaustion switches to `fallbackModel`, comment attribution records the **actual executed model**.

---

## 5. Attributed Comment Engine & Knowledge Promotion

Every comment is buffered in memory while streaming and atomically appended as **one JSON line** to `.pm/threads/<targetId>.jsonl` when a turn finishes (zero conflict with Markdown editing, zero `obsidian-git` churn).

### 5.1 Strict Author Attribution (`CommentAuthorSchema`)

- **Human**: `{ kind: "human", id, displayName, transport: "obsidian" | "mcp-session" }` (defaults `displayName` to plugin setting or `git config user.name`).
- **Bot**: `{ kind: "bot", botId, displayName, model, transport: "acp" | "mcp-swarm" | "mcp-teamwork" | "mcp-session", swarmWorkerName?, conversationId?, acpSessionId? }`.
- UI renders distinct Human avatars vs Bot badges displaying **Bot Name + Model + Transport** (e.g. `Frontend Bot · claude-sonnet-5-5-high · via Swarm`).

### 5.2 Document Inline Annotations & Knowledge Promotion

- CodeMirror 6 (`CM6`) extension highlights text selections anchored via W3C-style `DocTextAnchor` (`quote + prefix + suffix + heading`) so annotations survive line edits above/below.
- Comment threads include **Promote to Doc / Draft ADR** actions to keep `docs/` fresh and prevent documentation rot.

---

## 6. Permissions, Anti-Spam Approvals & Webhooks

### 6.1 Permission Presets (Global → Project → Bot)

1. `read-only` — `_meta.agy.disabledTools` physically blocks file edits and mutating commands.
2. `sandbox-auto` _(default)_ — Runs inside AGY sandbox; prompts only for out-of-sandbox or destructive actions.
3. `ask-before-write` — Auto-reads; approves every write/command.
4. `full-auto` — Auto-approves workspace edits & tests; blocks configurable dangerous command denylist.
5. `turbo` — **Fully autonomous zero-prompt execution**: `PermissionRouter` immediately auto-approves `session/request_permission` (or launches isolated sessions with `--dangerously-skip-permissions` when enabled in settings) so Agents run end-to-end unattended without pausing on tool prompts (recommended inside Requirement-level Worktrees or Swarm `share` workspaces). Optional destructive-command denylist guard can still be toggled per project, and every executed action remains recorded in collapsible `run-log` entries.

### 6.2 `PermissionRouter` Pipeline & Anti-Spam Approvals

To prevent `agy acp` from hanging indefinitely on `swarm` or tool calls without polluting permanent comment streams:

1. **4-Stage `PermissionRouter` (inside `pm-daemon`)**:
   - **Stage 1 — Destructive Denylist Guard**: Intercepts configured catastrophic commands (e.g., `rm -rf`, `git push --force`, credential path writes) unless explicitly disabled in `turbo`.
   - **Stage 2 — Role Hard Boundary**: Enforces `read-only` at runtime in addition to `_meta.agy.disabledTools`.
   - **Stage 3 — Orchestration & Safe MCP Auto-Allow**: Automatically approves `swarm`, `post_message`, `read_board`, `swarm_wait`, and non-destructive `pm_*` MCP tools (`pm_list_*`, `pm_get_*`, `pm_search_docs`, `pm_read_doc`, `pm_add_comment`, `pm_propose_*`, `pm_link_conversation`) so Swarm/Teamwork never stalls.
   - **Stage 4 — `turbo` Auto-Approve vs Pending Approval Queue**:
     - Under `turbo`: immediately resolves `session/request_permission` (`allow_once` / `allow_always`) with zero human interruption.
     - Under interactive presets: stores the pending JSON-RPC callback in `pendingApprovals`, pushes via WebSocket to the **Floating Approval Bar** + **Global Pending Approvals Drawer** (`Allow Once / Allow Session / Deny` + `Cancel Turn`), and fires `approval.requested` webhooks. Reconnecting Obsidian re-hydrates `pendingApprovals` automatically so background sessions never become zombies.
2. **Business Proposals (Saved in Comment Stream)**: Evergreen doc Diff cards (`proposal_doc`), Milestone/Task breakdown cards (`proposal_tasks`), and Bot clarification questions (`agent_question`).

### 6.3 Non-Intrusive Notifications & Webhook Event Bus

- In-app status bar badge + desktop notification (never forced modal popups).
- Webhook dispatcher supporting **Feishu, DingTalk, WeCom, Slack, Discord, and Custom JSON** for events: `approval.requested`, `agent.need_input`, `proposal.created`, `agent.completed`, `agent.failed`, `milestone.ready`.

---

## 7. Unified MCP Server & AGY Companion Plugin

### 7.1 `pm-daemon` MCP Tools

- **Discovery & Search**: `pm_list_projects`, `pm_get_project_overview`, `pm_search_docs(project, query, scope)`, `pm_read_doc(project, path)`
- **Bots & Execution Context**: `pm_list_bots(project)`
- **4-Tier Work Items**: `pm_list_requirements`, `pm_get_requirement`, `pm_list_tasks`, `pm_get_task`, `pm_update_task_status`, `pm_propose_tasks`
- **Attributed Collaboration**: `pm_get_thread`, `pm_add_comment`, `pm_propose_doc_update`, `pm_link_conversation`

### 7.2 AGY Companion Plugin (`packages/agy-plugin`)

- Auto-synced on `project.md` changes to `~/.gemini/config/plugins/bot-dashboard-pm/`:
  - Universal `/pm` skill + per-project quick entry skills (`/pm-<slug>`) injecting project repos, `qmd` search instructions, and `pm_list_bots` model rules.
  - `/pm link <targetId>` writes verified session conclusions and `conversation://<id>` links back into Obsidian comments.

---

## 8. Obsidian Plugin UI Views (React + TypeScript)

1. **Project Hub**: Multi-project switcher, repo health, evergreen doc freshness, active requirements summary, quick creation actions.
2. **Requirement & Milestone Workbench**: Linked `prd.md`/`rfc.md` tabs, Requirement Worktree toggle, Milestone cards with DoD checklists and nested Tasks.
3. **Multi-Dimensional Kanban**: Filter by Project / Requirement / Milestone; drag-and-drop status transitions write Task frontmatter and optionally prompt Bot dispatch.
4. **Bot Manager & Preset Gallery**: Full CRUD for Bots, 1-click import of disabled templates, model selector backed by `agy models`, permission presets, optional `.md` prompt editor.
5. **Unified Collaboration Sidebar + CM6 Inline Annotations**: Context-aware thread switching, `@bot` autocomplete, inline model override pill, streaming tokens, proposal Diff/Task cards, top Floating Approval Bar.
6. **Global Activity, Token Telemetry & Approvals Drawer**: Live ACP/Swarm status, `usage_update` context window/cache metrics, and centralized Pending Approvals inbox.

---

## 9. Technical Architecture & Acceptance Criteria

### 9.1 Vite+ Monorepo & Zod v4 Validation

- Managed via **Vite+ (`vp`)** with `pnpm` workspace catalogs:
  - `@bot-dashboard/core`: Pure TypeScript + **Zod v4** (`zod@^4.6.7`) schemas, Vault parsers, 3-tier model resolver, text-anchor matcher.
  - `@bot-dashboard/daemon`: Transparent auto-starting `pm-daemon` (PID/lockfile + Unix socket/loopback HTTP+WS, file-watcher loop prevention via write-origin tokens, QMD manager, Warm ACP Pool, MCP server, Webhook bus).
  - `@bot-dashboard/obsidian-plugin`: Thin React 19 + TypeScript UI + CM6 extension, zero native Node dependencies.
  - `@bot-dashboard/agy-plugin`: AGY Companion plugin templates & `/pm-<slug>` syncer.

### 9.2 Acceptance Criteria

1. All domain schemas (Bots, 4-tier Work Items, Human/Bot Attributed Comments, Webhooks) are strictly validated with **Zod v4** and covered by automated unit tests (`vp test`).
2. Only 1 Primary Bot is enabled by default with an empty prompt; all preset templates start disabled and are user-manageable via UI.
3. Every Bot comment across ACP, Swarm, Teamwork, and AGY sessions records `botId`, `displayName`, `model`, and `transport`.
4. `pm-daemon` runs outside Obsidian's Electron process so closing Obsidian never terminates running ACP/Swarm tasks, and `vp check` + `vp test` pass with zero errors.
