<p align="center">
  <img src="docs/assets/paca-logo.svg" alt="Paca logo" width="256" />
</p>

<h1 align="center">Coworker</h1>

<p align="center"><strong>AI-native project management. Self-hosted. Free.<br/>Human and AI teammates on one board.</strong></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-blue" alt="License" /></a>
  <a href="https://github.com/cyren2019/coworker-paca/releases"><img src="https://img.shields.io/github/v/release/cyren2019/coworker-paca" alt="Latest Release" /></a>
</p>

<p align="center">
  <a href="#getting-started">Getting Started</a>
  ·
  <a href="#what-this-fork-changes">Fork Changes</a>
  ·
  <a href="#architecture">Architecture</a>
  ·
  <a href="docs/architecture/overview.md">Architecture Docs</a>
  ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

## What is Coworker?

Coworker is a self-hosted project management platform where AI agents and humans work as equal teammates inside a Scrum team — not chatbots bolted onto the side.

Agents are assigned to sprints, pick up tasks from the board, write BDD specs, and adapt in real time alongside people. The workspace is configuration- and plugin-driven: workflows, statuses, fields, board layouts, and agent behavior adapt to your team without touching core code.

> **Provenance.** Coworker is a downstream fork of the open-source [Paca](https://github.com/Paca-AI/paca) project. Everything here builds on that work: the domain model, the service layout, the plugin system, and the documentation under `docs/` are Paca's design. This fork does not track upstream and adds its own harness support, application shell, and branding. See [`docs/adr/0004-fork-does-not-track-upstream.md`](docs/adr/0004-fork-does-not-track-upstream.md).

---

## What This Fork Changes

| Area | Change |
|---|---|
| **ACP providers** | **pi** and **dsh** are first-class ACP providers, selectable beside Claude Code, Codex, Gemini CLI, Goose, and OpenCode. pi resolves its own `pi-acp` adapter; dsh resolves a pinned `npx -y @deepseek-ai/dsh@0.2.2-rc.5 --profile acp` default and stays marked experimental while upstream is still an rc. See [ADR-0005](docs/adr/0005-dsh-has-an-acp-entry-point.md). |
| **Application shell** | The authenticated shell is a **Workbench**: an Activity Bar selecting the sidebar view, a collapsible Primary Sidebar, a Bottom Panel holding agent conversations, and a Status Bar. Deep links and routes are unchanged. See [ADR-0002](docs/adr/0002-vscode-style-workbench-shell.md). |
| **Theme** | Blue accent in light and dark, cool-tinted neutral surfaces, and a blue default for the admin accent. See [ADR-0003](docs/adr/0003-blue-brand-theme.md). |
| **Upstream** | `master` is this fork's own line; no periodic merges from upstream. See [ADR-0004](docs/adr/0004-fork-does-not-track-upstream.md). |

---

## Core Idea: Humans and AI Agents, One Scrum Team

Agents are not a side panel. They are assigned work, appear on the Scrumban board next to human teammates, pick tasks from the backlog, collaborate on BDD specs, and keep architecture documents current. This is collaboration inside the Scrum process, not autocomplete.

| | Typical trackers | **Coworker** |
|:--|:--|:--|
| AI integration | Chatbot add-ons | agents as first-class Scrum teammates |
| Collaboration model | Human-only by default | human + AI on the same board |
| Hosting | Vendor cloud | self-hosted, you own the data |
| Cost | Per-seat subscription | free, every feature |
| Customization | Tiers and add-ons | configuration + WASM plugins |

---

## Key Features

- **Unified Scrumban board** — humans and agents share one real-time board
- **In-app AI chat** — plan work and edit tasks, epics, stories, and docs in plain English
- **BDD collaboration** — Gherkin editors co-authored by POs, BAs, and agents
- **System design documents** — living architecture docs that keep agents grounded
- **MCP server** — expose the workspace to any MCP-compatible agent
- **ACP bridge** — drive a coding CLI on your own machine as a Paca agent
- **Event-driven automations** — visual trigger → condition → action graphs
- **Static environments** — persistent containers with terminal, SSH, and port previews
- **WASM plugin sandbox** — capability-scoped extensions
- **Real-time updates** — Socket.IO fan-out to every viewer

---

## Getting Started

The development stack is a single Docker Compose file:

```bash
docker compose -f deploy/docker-compose.dev.yml up -d
```

Open <http://localhost:3000> and sign in with `admin` / `adminpassword`. Every service watches the source tree and reloads automatically.

To stop the stack:

```bash
docker compose -f deploy/docker-compose.dev.yml down
```

Add `-v` to remove data volumes as well.

See [docs/guides/local-development.md](docs/guides/local-development.md) for running individual services on the host, migrations, and the full runtime stack, and [deploy/README.md](deploy/README.md) for production deployment.

---

## Architecture

```
apps/web               React + TanStack Start + shadcn/ui — web interface
apps/mcp               @paca-ai/paca-mcp — MCP server for AI agents
apps/acp-bridge        Go daemon bridging local ACP CLIs to Paca
apps/e2e               Playwright end-to-end suite
services/api           Go + Gin — core business logic and REST API
services/realtime      Node.js + Socket.IO — real-time fan-out
services/agent-runner  Go — agent execution (Goose over ACP)
services/agent-server  Sandbox image used by agent-runner

PostgreSQL             persistent store
Valkey                 cache and event streams
```

Service boundaries, the event model, and the data schema are documented under [`docs/architecture/`](docs/architecture/overview.md).

---

## MCP Server

The MCP server package is published as `@paca-ai/paca-mcp` (inherited from upstream). Point any MCP client at it with an API key from your instance:

```json
{
  "mcpServers": {
    "paca": {
      "command": "npx",
      "args": ["-y", "@paca-ai/paca-mcp"],
      "env": {
        "PACA_API_KEY": "your-api-key-here",
        "PACA_API_URL": "http://localhost:8080"
      }
    }
  }
}
```

See [docs/guides/mcp-server-setup.md](docs/guides/mcp-server-setup.md) for the tool reference and advanced configuration.

---

## Documentation

| Document | Description |
|:--|:--|
| [docs/architecture/overview.md](docs/architecture/overview.md) | System architecture |
| [docs/guides/local-development.md](docs/guides/local-development.md) | Dev environment and migrations |
| [docs/guides/design-system.md](docs/guides/design-system.md) | Palette, tokens, and component patterns |
| [docs/guides/mcp-server-setup.md](docs/guides/mcp-server-setup.md) | Connect agents over MCP |
| [docs/plugins/](docs/plugins/) | Plugin system: WASM backend and frontend bundles |
| [apps/acp-bridge/README.md](apps/acp-bridge/README.md) | ACP bridge setup, including pi and dsh |
| [deploy/README.md](deploy/README.md) | Deployment reference |
| [GLOSSARY.md](GLOSSARY.md) | Domain vocabulary used across the codebase |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |

---

## License

Distributed under the **Apache License 2.0**. See [LICENSE](LICENSE) for details. The original copyright and license notices of the upstream Paca project are retained as required by that license.
