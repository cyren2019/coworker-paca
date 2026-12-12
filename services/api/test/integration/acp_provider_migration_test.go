package integration_test

// Test for migrations/000106_add_pi_and_dsh_acp_providers.sql: applies the
// migrations up to and including 000105 (the release before pi/dsh), inserts
// an agent holding each pre-existing acp_provider value, then applies 000106
// and asserts the new values are accepted while every old value still is, and
// an unknown value is still refused.
//
// Needs a disposable Postgres: set PACA_TEST_PG_DSN (see iam_migration_test.go).

import (
	"testing"

	"github.com/google/uuid"

	"github.com/Paca-AI/api/internal/platform/database"
)

const (
	piDshMigrationFile  = "000106_add_pi_and_dsh_acp_providers.sql"
	piDshMigrationPrior = "000105_add_conversation_interrupt_reason_and_retry.sql"
)

func TestPiAndDshACPProviderMigration(t *testing.T) {
	db := newMigrationTestDB(t)

	// The schema as the previous release left it — the constraint this
	// migration replaces was last declared by 000071.
	if err := database.RunMigrationsFS(db, migrationsThrough(t, piDshMigrationPrior)); err != nil {
		t.Fatalf("migrate to 000105: %v", err)
	}

	project := uuid.New()
	mustExec(t, db, `INSERT INTO projects (id, name) VALUES ($1, 'P')`, project)

	// insertAgent uses the bare minimum an acp agent row needs; the provider
	// check is what this test exercises.
	insertAgent := func(provider string) (id uuid.UUID, err error) {
		id = uuid.New()
		_, err = db.ExecContext(t.Context(),
			`INSERT INTO agents (id, project_id, name, handle, llm_provider, llm_model, llm_api_key_secret, agent_type, acp_provider)
			 VALUES ($1, $2, $3, $4, '', '', '', 'acp', $5)`,
			id, project, "A-"+id.String()[:8], "a-"+id.String()[:8], provider)
		return id, err
	}

	// Each old value is still accepted on the pre-migration schema.
	for i, provider := range []string{"claude-code", "codex", "gemini-cli", "goose", "opencode", "custom"} {
		if _, err := insertAgent(provider); err != nil {
			t.Fatalf("pre-migration insert of %q (%d) should succeed: %v", provider, i, err)
		}
	}

	// And the new values are refused before the migration.
	if _, err := insertAgent("pi"); err == nil {
		t.Fatal("pre-migration insert of pi should violate the old constraint")
	}
	if _, err := insertAgent("dsh"); err == nil {
		t.Fatal("pre-migration insert of dsh should violate the old constraint")
	}

	if err := database.RunMigrationsFS(db, migrationsThrough(t, piDshMigrationFile)); err != nil {
		t.Fatalf("apply %s: %v", piDshMigrationFile, err)
	}

	// The old constraint is gone: a fresh database can now hold both new
	// values, and every old value still inserts.
	for _, provider := range []string{"claude-code", "codex", "gemini-cli", "goose", "opencode", "custom", "pi", "dsh"} {
		if _, err := insertAgent(provider); err != nil {
			t.Errorf("post-migration insert of %q should succeed: %v", provider, err)
		}
	}

	// An unknown value is still refused
	// ("violates check constraint ck_agents_acp_provider").
	if _, err := insertAgent("not-a-real-provider"); err == nil {
		t.Fatal("post-migration insert of an unknown provider should be refused")
	}

	// The one-shot migration is now recorded as applied, so a later boot
	// replaying every file does not re-run it.
	var applied bool
	if err := db.QueryRowContext(t.Context(),
		`SELECT EXISTS (SELECT 1 FROM schema_migrations WHERE filename = $1)`, piDshMigrationFile,
	).Scan(&applied); err != nil {
		t.Fatal(err)
	}
	if !applied {
		t.Errorf("%s was not recorded in schema_migrations", piDshMigrationFile)
	}
}
