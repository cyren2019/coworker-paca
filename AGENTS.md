# AGENTS.md

This repo is a fork of [Paca-AI/paca](https://github.com/Paca-AI/paca) at `cyren2019/coworker-paca`, used for downstream customization. `master` tracks upstream; feature work belongs on its own branch.

Repository shape, development setup, and plugin development are documented in [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/architecture/overview.md](docs/architecture/overview.md).

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on `cyren2019/coworker-paca`, driven by the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage roles, with label strings equal to their names. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
