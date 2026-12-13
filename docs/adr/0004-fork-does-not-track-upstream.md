# This fork does not track upstream

This repository is a downstream fork of `Paca-AI/paca` used for internal customization: additional harness support and a different application shell. Both are product-direction changes upstream has no reason to accept, and the shell work touches a design system upstream maintains deliberately. We chose to stop syncing from upstream rather than to keep a merge habit, which means the fork's history is its own and upstream is a read-only reference.

## Considered Options

- **Periodic upstream merges with tightly scoped changes.** Rejected: the shell restructure cannot be scoped tightly enough to survive merges, and merge cost would land on every future change rather than once.
- **Upstream the harness work, keep the shell local.** Rejected as a workflow, though individual harness changes remain cheap enough to offer upstream if that ever becomes useful.

## Consequences

- `master` mirrors upstream and is not where work happens; feature work lands on long-lived `dev`, with the harness work and the workbench work on separate branches.
- Upstream fixes are not received automatically. Anything upstream fixes has to be pulled by hand if it matters.
- The fork owns its own release and distribution path — including rebuilding `paca-acp-bridge` when the ACP provider registry gains an entry, since users install that binary rather than compiling it.
