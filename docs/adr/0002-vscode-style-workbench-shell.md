# The workbench adopts a VSCode-style shell

The authenticated shell is currently a single scrolling sidebar beside the routed content. It mixes global destinations, project navigation, and project-internal pages in one column, which makes "where am I" and "what else is open" hard to answer. We are restructuring it into a workbench: an **Activity Bar** that selects a view, a **Primary Sidebar** showing that view's tree, a **Bottom Panel** for agent conversations, and a **Status Bar**.

We deliberately chose the half-split over a strict VSCode clone. The Activity Bar carries global destinations only (my work, projects, conversations, files, admin); project-internal navigation (agents, environments, conversations, automation, team, activity, settings) stays in the Primary Sidebar. A strict clone would move project navigation into the content area and redo the project information architecture, which cascades through 39 project end-to-end specs for a marginal gain in resemblance.

## Considered Options

- **Strict VSCode layout** (activity bar selects content views; project nav moves to the content area). Rejected: far larger blast radius, no corresponding user benefit.
- **Keep the current single sidebar, restyle only.** Rejected: the complaint is about structure, not paint.

## Consequences

- The Bottom Panel holds agent conversations only. Environment terminals are explicitly out of scope for this change.
- Three breakpoints replace the single 768px mobile check: full chrome at ≥1280px, collapsible primary sidebar and overlay panel in between, and the current single-sidebar plus floating chat below 768px.
- Width persistence reuses the existing pane-width mechanism rather than introducing a new one.
