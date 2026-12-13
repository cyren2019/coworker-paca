# New harnesses are registered as ACP providers, not as execution engines

Paca already has three execution paths — `llm` (Goose in a Paca sandbox), `provider_cli` (Goose shelling out to a CLI inside that sandbox), and `acp` (a CLI on the user's own machine, reached through `apps/acp-bridge`). Adding pi, dsh, hermes, or any future harness could mean adding a registry entry to the ACP path, gating on Goose's CLI-provider whitelist for the `provider_cli` path, or building a general engine abstraction inside `services/agent-runner`. We chose the ACP path: it is the only one whose extension cost is a manifest entry plus a validation constant, it needs no change to Goose, and it keeps the harness's own auth and MCP configuration on the user's machine where it already lives.

## Consequences

- A new harness is unsupported until it speaks ACP or has an ACP adapter published. hermes currently has neither, so it is out of scope until one exists.
- The ACP path deliberately does not inject Paca's MCP servers or skills; that is a `provider_cli` concern. Users configure the harness themselves.
- `services/agent-runner` keeps Goose as its only engine. Revisiting that is a separate decision with a much larger blast radius.
