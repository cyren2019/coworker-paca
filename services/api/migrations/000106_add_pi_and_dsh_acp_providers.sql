-- 000106_add_pi_and_dsh_acp_providers.sql
-- Issue #1: adds 'pi' and 'dsh' to the set of built-in acp_provider values
-- (Go-layer validation updated in agentdom.ValidACPProviders/
-- ACPProviderPi/ACPProviderDsh). apps/acp-bridge resolves pi's launch
-- command itself (`npx -y pi-acp@0.0.36`, the version the bridge
-- pins). This migration originally recorded dsh as command-requiring;
-- that is no longer true — dsh resolves a pinned default command too, and
-- only 'custom' requires an explicit acp_command (ADR-0005).
--
-- No data rewrite is needed: every existing row already holds a value inside
-- the new set. Dropping and re-adding the constraint is the only way to
-- widen a CHECK, following 000037 (goose) and 000071 (opencode).
--
-- Drops and recreates ck_agents_acp_provider (last defined by
-- 000071_add_opencode_acp_provider.sql).

BEGIN;

ALTER TABLE agents DROP CONSTRAINT IF EXISTS ck_agents_acp_provider;

ALTER TABLE agents ADD CONSTRAINT ck_agents_acp_provider
    CHECK (acp_provider IN ('claude-code', 'codex', 'gemini-cli', 'goose', 'opencode', 'pi', 'dsh', 'custom'));

COMMIT;
