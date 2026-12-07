# Empirical Feasibility Research: Google Antigravity (AGY) ACP, Swarm, Teamwork & Bot Architecture

> **Date**: 2026-12-07  
> **Target Environment**: `Antigravity ACP Server v1.5.25` (local `agy acp` stdio JSON-RPC), `native_swarm/SKILL.md`, AGY CLI & `/teamwork` docs  
> **Purpose**: Empirically verify whether `agy acp` exposes `swarm`, `teamwork`, per-worker model selection, warm session reuse (`resume` / `fork`), and token telemetry — and use those verified facts to finalize how Bots and dual-channel orchestration are designed in `bot-dashboard`.

---

## 1. Executive Summary

| Question                                                                                   | Empirical Verdict                                                                                                                                                                                                                                   | Impact on `bot-dashboard` Design                                                                                                                                  |
| :----------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Does `agy acp` declare `swarm` & `teamwork`?                                               | **YES.** `session/new` emits `available_commands_update` with **119 commands**, including `swarm`, `teamwork`, `boost`, `goal`, `plan`, and `run-workflow`.                                                                                         | Obsidian Kanban/Comment triggers do not need a custom Swarm clone; a Project Warm ACP Coordinator can invoke native `/swarm` and `/teamwork`.                     |
| Are the orchestration tools actually callable in `agy acp`?                                | **YES.** Live prompt confirmed `swarm`, `invoke_subagent`, `define_subagent`, `run_workflow`, and `call_mcp_tool` are all present.                                                                                                                  | Dual-channel convergence: both AGY App/CLI and Obsidian ACP sessions share the exact same Bot Registry (`pm_list_bots`).                                          |
| Does `swarm` execute inside `agy acp` and support per-worker model selection?              | **YES.** Live `swarm(action: "models")` inside `agy acp` reached `status: "completed"` and returned **20 selectable models** (Claude Opus/Sonnet 5.5, Gemini 4 Carbon/Hydrogen/Neon, Orchestrator Carbon/Argon/Neon).                               | Workers can be pinned per Bot via `swarm add(model=...)` and switched mid-flight via `swarm model`.                                                               |
| Does `agy acp` support warm sessions, `fork`, custom prompts, and dynamic model switching? | **YES.** `initialize` advertises `sessionCapabilities: { resume, load, list, close, additionalDirectories, fork }` and `_meta.antigravity.systemPrompt.append`. All three (`systemPrompt.append`, `set_config_option`, `session/fork`) passed live. | Eliminates cold-start token burn by maintaining a Project-scoped Warm ACP Pool + `session/fork` for isolated Bot runs.                                            |
| What is the real cold-start vs warm-cache token cost?                                      | Cold turn: `21,094` input tokens (`0` cached). Follow-up turn: `19,918` `cachedReadTokens` (~78% cache hit).                                                                                                                                        | Validates keeping **AGY App/CLI + MCP + Swarm/Teamwork** as Channel A and **Project Warm ACP + MCP** as Channel B instead of cold-spawning `agy acp` per comment. |

---

## 2. Live Probe Evidence (`Antigravity ACP Server v1.5.25`)

### 2.1 Protocol Handshake (`initialize`)

```json
{
  "protocolVersion": 1,
  "agentInfo": { "name": "Antigravity ACP Server", "version": "1.5.25" },
  "agentCapabilities": {
    "loadSession": true,
    "promptCapabilities": { "image": true, "audio": false, "embeddedContext": true },
    "sessionCapabilities": {
      "resume": {},
      "close": {},
      "load": {},
      "list": {},
      "additionalDirectories": {},
      "fork": {}
    },
    "_meta": {
      "antigravity": {
        "tier": true,
        "systemPrompt": { "append": true },
        "autoReview": true
      }
    }
  }
}
```

### 2.2 Session Creation, Config Options & Available Models (`session/new`)

`session/new` succeeded with `_meta.antigravity.systemPrompt.append` and returned:

- **`configOptions`**:
  - `model`: `gemini-4-neon`, `gemini-4-carbon`, `gemini-4-hydrogen`, `gemini-pro-orchestrator-neon`, `gemini-pro-orchestrator`, `gemini-pro-orchestrator-argon`, `claude-opus-5-5`, `claude-sonnet-5-5`
  - `thought_level`: `low`, `medium`, `high`, `xhigh`
  - `mode`: `default`, `accept-edits`, `auto`, `plan`
- **20 `availableModels` IDs** (combining model + thinking tier, plus the 3 Orchestrator dispatch models).
- **`session/set_config_option`**: Live switch to `model: "gemini-pro-orchestrator-neon"` and `thought_level: "low"` succeeded immediately.
- **`session/fork`**: Live fork from an existing session returned a new warm `sessionId` immediately.

### 2.3 Live `swarm(action: "models")` Execution in `agy acp`

With permissions handled cleanly (`session/request_permission` or `--dangerously-skip-permissions`), a prompt inside `agy acp` invoked:

```json
{
  "sessionUpdate": "tool_call_update",
  "name": "swarm",
  "args": { "action": "models" },
  "status": "completed"
}
```

And returned:

> _"Retrieved 20 available swarm models (Claude Opus/Sonnet 5.5, Gemini 4 Carbon/Hydrogen/Neon, and Orchestrator Carbon/Argon/Neon)."_

Token telemetry observed during the live probes:

- Cold `session/new` turn: `inputTokens: 21094`, `outputTokens: 198`, `cachedReadTokens: 0`, `totalTokens: 21292`
- Follow-up turn (`usage_update` + final `usage`): `inputTokens: 25510`, `outputTokens: 127`, `cachedReadTokens: 19918`, context window size `1,048,576`

---

## 3. Critical Pitfalls Discovered & Design Countermeasures

### Pitfall 1: Swarm's Default Same-Model Rule (`native_swarm/SKILL.md` L222-226)

`native_swarm/SKILL.md` explicitly instructs the Swarm Coordinator:

> _"Run every worker on your own model — the one the user chose for this conversation — by leaving `model` off `add`. Do not pick other models on your own initiative... The exception is the user: if they ask for a different model, for one worker or for all of them, use exactly the model they asked for."_

**Countermeasure in `bot-dashboard` (3-Layer Override Contract)**:

- Every Bot stores an explicit user-chosen `defaultModel` (plus optional `fallbackModel` and project-level overrides in `project.md`).
- When the Coordinator calls MCP `pm_list_bots(project)`, the `BotDispatchManifest` response embeds `modelSelectionPolicy` (`source: "user_configured_in_bot_dashboard"`, `mandatory: true`) and pre-resolved `resolvedModel` values, instructing the Coordinator to pass `model=<resolvedModel>` in every `swarm add` call.
- Both Warm ACP trigger prompts and `/pm` Skill enforce this explicitly, while `pm-daemon` monitors Warm ACP `tool_call` events to catch mismatches (`swarm(action="model")`) and ensures comment attribution always records the actual executed model.

### Pitfall 2: Unhandled `session/request_permission` Stalls Swarm/Tool Calls

During initial probes without permission handling, `swarm(action: "models")` stalled in `status: "in_progress"` when the client did not respond to ACP permission requests.

**Countermeasure in `bot-dashboard` (4-Stage `PermissionRouter`)**:

- `pm-daemon` implements a 4-stage `PermissionRouter` handling `session/request_permission` across **5 Permission Presets** (`read-only` / `sandbox-auto` / `ask-before-write` / `full-auto` / **`turbo`**):
  1. Destructive command denylist guard (configurable).
  2. Role hard boundary (`read-only` runtime enforcement).
  3. Automatic allow for coordination primitives (`swarm`, `post_message`, `read_board`, `swarm_wait`) and non-destructive `pm_*` MCP tools so Swarm never stalls.
  4. Under **`turbo`**, `session/request_permission` is auto-approved immediately for unattended end-to-end execution; under interactive presets, pending callbacks go to Obsidian's **Floating Approval Bar + Global Pending Approvals Drawer** (with WebSocket re-hydration and `approval.requested` webhooks), never spamming permanent task comments.

### Pitfall 3: Cold-Start Token Burn (~21k Input Tokens per Fresh `session/new`)

Spawning a fresh `agy acp` session for every comment or subtask repeatedly pays the ~21k system/tool schema input token cost without prompt cache reuse.

**Countermeasure in `bot-dashboard`**:

1. **Channel A (AGY Hot Session)**: Users working directly inside AGY App/CLI operate in a single warm conversation, read project truth via MCP (`pm_get_project_overview`, `pm_search_docs`, `pm_list_bots`), and fan out parallel work via native `/swarm` (using `fork` for shared context and `waiting` sleep at zero cost) or `/teamwork`.
2. **Channel B (Obsidian Warm ACP Pool)**: `pm-daemon` maintains a **Project-scoped Warm ACP Coordinator Session** per active project (`session/resume` + idle TTL).
   - Single-Bot task mentions reuse `(thread × bot)` or `session/fork` from the warm project coordinator (except Bots with `executionStyle: "fresh-context"`, such as independent Reviewers, which intentionally start clean).
   - Multi-task / Requirement parallel dispatch in Obsidian triggers `/swarm` or `/teamwork` directly inside the Warm ACP Coordinator, which reads `pm_list_bots` and dispatches Workers that write attributed comments back via MCP.
   - A `pm-daemon` multi-ACP fallback path is retained solely as a defensive safety net if a user's `agy` tier or environment disables `/swarm` or `/teamwork` in `available_commands_update`.

---

## 4. Resulting Bot & Orchestration Architecture

1. **Zero Forced Built-in Prompts**:
   - Only **1 Primary Bot** (`@main`) is enabled out of the box, with an **empty system prompt** and user-selected model.
   - **5 Opt-in Preset Templates** (`@analyst`, `@architect`, `@coder`, `@reviewer`, `@doc`) ship **disabled by default** in the Bot Template Gallery so users can import, rename, customize, or delete them freely.
2. **Unified Bot Registry (`.pm/bots.json` + optional `.pm/bots/<id>.md`)**:
   - Managed visually in the Obsidian plugin UI.
   - Exposed to both AGY Swarm/Teamwork and ACP via MCP `pm_list_bots(project)`.
   - Uses 3-tier model resolution: `inline override > project modelOverrides > bot defaultModel`, dynamically populated from `agy models`.
3. **Strict Author Attribution**:
   - Every comment persisted to `.pm/threads/*.jsonl` carries Zod-validated attribution: `human` (with display name & surface) vs `bot` (with `botId`, `displayName`, exact `model`, `transport` such as `mcp-swarm` / `mcp-teamwork` / `acp`, plus optional `swarmWorkerName` and `conversationId`).
