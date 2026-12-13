# Coworker

Coworker is a fork of Paca. This glossary keeps Paca's vocabulary unchanged.

A self-hosted project-management platform where human and AI members of a Scrum team work on the same board. One bounded context shared by `apps/web`, `apps/mcp`, and `services/api`; the services are runtime surfaces, not separate contexts.

## Language

### Agents and execution

**Agent**:
An AI member of a **Project**, holding a **Role**, a system prompt, and an execution configuration. Treated as a peer of a human **Member** in every product surface.
_Avoid_: bot, assistant, teammate

**Agent Type**:
Which execution path an **Agent**'s **Conversation** takes: `llm`, `acp`, or `provider_cli`.
_Avoid_: agent kind, runtime type

**ACP Provider**:
The coding CLI a user runs on their own machine, reached through **ACP**. Chosen from the built-in set or supplied as a custom command.
_Avoid_: client, adapter

**Harness**:
An open-source coding-agent runtime that can be driven over **ACP**. A **Harness** becomes available by being registered as an **ACP Provider**; it is not a separate execution engine inside Paca.
_Avoid_: engine, backend, agent framework

**Provider CLI**:
A coding CLI that Paca runs *inside* its own sandbox, through Goose's CLI-providers feature. Distinct from an **ACP Provider**, which runs on the user's machine.
_Avoid_: sandbox provider, local CLI

**Agent Conversation**:
One execution session created for one **Trigger**. Its events are recorded and streamed back to the board.
_Avoid_: session, run, thread

**Trigger**:
The event that creates an **Agent Conversation**: task assignment, a comment mention, or a direct chat message.

### Work interface

**Workbench**:
The authenticated application shell — the frame around every **Project** page.

**Activity Bar**:
The narrow icon rail at the far left of the **Workbench**. Selects which view the **Primary Sidebar** shows.
_Avoid_: toolbar, nav rail, sidebar (bare)

**Primary Sidebar**:
The collapsible column to the right of the **Activity Bar**. Its contents follow the **Activity Bar** selection.
_Avoid_: side nav, secondary sidebar

**Bottom Panel**:
The collapsible region docked beneath the main content, holding the **Agent Conversation** surface. Docks on wide viewports and overlays on narrow ones.
_Avoid_: drawer, console

**Status Bar**:
The thin strip along the bottom of the **Workbench** showing connection state, current **Project**, running **Agent Conversation** count, theme control, and version.
_Avoid_: footer, statusline
