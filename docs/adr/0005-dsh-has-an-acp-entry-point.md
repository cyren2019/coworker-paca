# dsh has an ACP entry point

Spec #1 and [ADR-0001](0001-harnesses-are-acp-providers.md) recorded that **dsh** (DeepSeek Harness) had no executable entry point: its ACP support was said to be an alpha library (`@deepseek-ai/dsh-acp-app`) with nothing to spawn, so `dsh` was registered as a named ACP provider that **required the user to supply a launch command**, and was marked `experimental`.

That premise no longer holds. `@deepseek-ai/dsh` publishes a `dsh` binary and documents `dsh --profile acp` as an ACP stdio server over stdin/stdout. A provider the product lists should work without the user reconstructing its invocation.

## Decision

- `dsh` gets a default launch command in the bridge registry: `npx -y @deepseek-ai/dsh@0.2.2-rc.5 --profile acp`, pinned to an exact version like every other adapter.
- `ACPProvidersRequiringCommand` shrinks to `custom` only.
- `dsh` **stays `experimental`**. The marker is presentation-only and still communicates that upstream is on a release candidate.
- A named provider's registry default wins over a stored `acp_command`, as for every other named provider. Existing `dsh` agents that stored a command will use the default after upgrade; this is documented, not special-cased.

## Considered Options

- **Keep requiring a command.** Rejected: the stated reason — no executable — is false, and requiring users to guess an invocation for a provider the UI lists is the failure mode the original decision set out to avoid.
- **Drop the `experimental` marker with the command.** Rejected: the default command is sound, but the upstream package is still `0.2.2-rc.5` and publishes `next`/`alpha` lines. The marker costs nothing and keeps the risk visible.
- **Pin the `next` tag (`0.3.0-rc.1`).** Rejected: `latest` is upstream's own recommendation and matches how the other adapters are pinned; the marker already carries the rc caveat.

## Consequences

- Every comment and document that repeats "no executable entry point" is now wrong and must be corrected — `provider.go`, the provider tests, `api-design.md`, `overview.md`, and the web metadata comment.
- The comment in migration `000106` still records the old command-requiring premise. The run-once convention leaves applied migrations exactly as they are, so the corrected record lives here and in `docs/ai-agent/*`, not in an edited migration file.
- The dsh create form no longer asks for a command, so the ACP command field only appears for `custom`.
- If upstream changes its ACP subcommand, the pinned version is the single place to update, as with the other adapters.
