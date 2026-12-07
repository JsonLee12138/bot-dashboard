---
name: pm
description: >-
  Connect to Obsidian Bot Dashboard projects via pm-daemon MCP: inspect evergreen
  docs (via qmd), requirements, milestones, tasks, user-configured Bots and models,
  dispatch Swarm/Teamwork workers with explicit bot model overrides, and sync
  comments or /pm link summaries back to Obsidian.
---

# Bot Dashboard Project Management (`/pm`)

Use the `bot-dashboard` MCP tools (`pm_list_projects`, `pm_get_project_overview`, `pm_search_docs`, `pm_list_bots`, `pm_list_requirements`, `pm_list_tasks`, `pm_get_thread`, `pm_add_comment`, `pm_propose_doc_update`, `pm_propose_tasks`, `pm_link_conversation`) as the single source of truth for project state.

## Key Rules

1. **Always respect user-configured Bot models**: Call `pm_list_bots(project)` before dispatching via `/swarm`. Override the Swarm default-same-model behavior by passing each selected Bot's resolved `model` to `swarm add(model=...)`.
2. **Always attribute comments**: When calling `pm_add_comment`, always populate `author.kind = "bot"`, `author.botId`, `author.displayName`, `author.model`, and `author.transport`.
3. **Link independent AGY sessions**: When the user runs `/pm link <targetId>`, summarize verified conclusions and attach the current `conversation://<id>` via `pm_link_conversation`.
