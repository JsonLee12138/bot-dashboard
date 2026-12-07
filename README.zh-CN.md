<h1 align="center">bot-dashboard</h1>

<p align="center">
  <a href="README.md">English</a> | <b>简体中文</b>
</p>

<p align="center">
  <strong>面向 Google Antigravity (AGY) 的 AI 原生 Obsidian 项目管理与多 Agent 协同中枢</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-19-61DAFB.svg" alt="React 19" />
  <img src="https://img.shields.io/badge/Zod-v4-3E67B1.svg" alt="Zod v4" />
  <img src="https://img.shields.io/badge/Vite+-Monorepo-646CFF.svg" alt="Vite+" />
  <img src="https://img.shields.io/badge/AGY-ACP%20%7C%20MCP%20%7C%20Swarm%20%7C%20Teamwork-8A2BE2.svg" alt="Google Antigravity" />
</p>

**`bot-dashboard`** 将你的 **Obsidian Vault** 打造为独立于代码仓库的工程协作中枢——结合 **版本化项目文档（`obsidian-git` + `qmd`）**、**大厂四层研发交付体系（`Project → Requirement → Milestone → Task`）**、**完全可定制的多模型 Bot 注册表**，以及基于 **MCP、热会话 ACP、Swarm 与 Teamwork** 的 **AGY 双通道协同**。

---

## 核心特性

- **代码与文档解耦 + 分层向量检索**：跨多仓库项目的常青基石文档（`PRODUCT.md`、`ARCHITECTURE.md`、`DESIGN.md`、`ENGINEERING.md`、`ADRs`）独立沉淀在 Obsidian，由 `obsidian-git` 管版本、`qmd` 分集合向量化（`docs` 常青高权 vs `work` 过程归档）。
- **四层企业级建模 + 轻量直通车**：`项目 → 需求（按需独立 Worktree）→ 里程碑 → 任务`，并保留 `Quick Task / Bug` 免仪式直通通道。
- **双通道协同 & 告别 ACP 冷启烧 Token**：
  - **通道 A（AGY App/CLI）**：在热会话中通过 `/pm` 或自动同步的 `/pm-<项目>` 调 MCP 查文档、读取插件配好的 Bot 与模型，直接用原生 `/swarm`（按 Bot 独立指定模型）或 `/teamwork` 并行派发。
  - **通道 B（Obsidian 看板/评论）**：通过 **项目级常驻热 ACP 协调会话**（`session/resume` + `session/fork` + 实测已支持的原生 `/swarm`/`/teamwork`）触发执行，避免每次冷启消耗 ~21k 输入 Token。
- **不强加人设的 Bot 体系**：默认仅启用 **1 个主 Bot**（提示词默认留空），另内置 **默认未启用的可选模板库**（`analyst` / `architect` / `coder` / `reviewer` / `doc`），全部在插件 UI 可视化增删改查并由 MCP 实时暴露给 AGY。
- **严格人机署名评论与知识沉淀**：追加式 `.pm/threads/*.jsonl` 严格记录人类作者或 Bot 身份（`botId`、`displayName`、`model`、`transport`、`swarmWorkerName`、`conversationId`），支持文档划词批注与一键沉淀 ADR。
- **防刷屏审批与 Webhook 推送**：高频工具授权走悬浮审批条与全局待审批抽屉（绝不刷屏评论流），支持飞书 / 钉钉 / 企业微信 / Slack / Discord / 自定义 HTTP Webhook 通知。

---

## 架构与文档

- **[AGY ACP / Swarm / Teamwork 实测可行性调研报告](docs/RESEARCH-AGY-ACP-SWARM.md)**
- **[完整产品需求文档 (PRD)](docs/PRD.md)**

---

## 开发命令

```bash
# 安装依赖
vp install

# 格式化、Lint 与类型检查
vp check

# 运行单元测试
vp run -r test

# 全量构建
vp run -r build
```

---

## 开源协议

[MIT](LICENSE) © 2026 Json Lee
