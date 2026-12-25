# Voss Agent Skills

Practical, independently reviewed workflows for software engineers and AI coding agents.

Voss Agent Skills is a catalog of reusable Agent Skills, built around small, focused instructions and testable outcomes. Each skill provides a clear trigger, scoped workflow, safeguards, and an example. Skills are not autonomous permission grants.

## Status

**Initial v0.1 development series.** This is an independent MIT-licensed source catalog, not an installed agent or hosted service. No affiliation with or endorsement by any host provider is implied.

## Requirements

Node.js 22 or later. The catalog validator and its tests have no external dependencies; no package installation, API token, model calls, or network access is needed.

```sh
npm run validate
npm test
```

The first command validates skill metadata, directory layout, local links, and selected file-safety invariants. The second runs deterministic validator fixtures. Passing the validator does not certify a skill's behavior or safety; an independent human or agent review remains necessary.

## Catalog

Read the skill and its acceptance scenarios before use.

| Skill | Purpose | Behavioral scenarios |
| --- | --- | --- |
| [PR review](skills/pr-review/SKILL.md) | Evidence-based review of code changes | [Acceptance](skills/pr-review/references/acceptance.md) |
| [Security review](skills/security-review/SKILL.md) | Defensive security findings for authorized repositories | [Acceptance](skills/security-review/references/acceptance.md) |
| [Regression test engineer](skills/regression-test-engineer/SKILL.md) | Reproduce defects and verify repairs | [Acceptance](skills/regression-test-engineer/references/acceptance.md) |
| [Search readiness audit](skills/search-readiness-audit/SKILL.md) | Technical SEO, AEO, and GEO readiness | [Acceptance](skills/search-readiness-audit/references/acceptance.md) |
| [Release readiness](skills/release-readiness/SKILL.md) | Documentation and release candidate evidence | [Acceptance](skills/release-readiness/references/acceptance.md) |

These are authored instruction workflows, not a promise of model behavior. Local structural and validator fixture checks passed; 37 synthetic behavioral scenarios have been manually reviewed ([evidence](docs/INITIAL-EVALUATION.md)); five additional [blind spot cases](docs/BLIND-EVALUATION.md) met their case criteria. Offline project-scoped discovery passed for all five on Codex CLI 0.172.0-alpha.2 (Linux). Actual model invocation and other hosts remain unverified.

The catalog uses the Agent Skills folder convention. Compatibility must be tested with each intended host; the catalog does not claim automatic installation, cross-host parity, or model-specific certification.

## Use in an Agent Skills-compatible host

Choose one skill, inspect its entire folder and follow the host's current installation instructions. For Codex project-scoped usage, the documented manual layout is `.agents/skills/<skill-name>/SKILL.md` with the skill's relative resources preserved. For example, to prepare `pr-review`, the full `skills/pr-review/` directory belongs at `.agents/skills/pr-review/` in the target project. Do not overwrite an existing skill without reviewing it.

Invoke the selected skill through the supported host interface or request its documented workflow explicitly. For example: "Review this branch against main using pr-review; report findings only and do not run deployments." Skills do not confer permissions or guarantee specific model behavior. Test against a disposable project and synthetic inputs first.

See [OpenAI's skill concepts](https://developers.openai.com/plugins/concepts/skills) and [Codex manual skill location example](https://developers.openai.com/api/reference/cli) for current host guidance. The local catalog validator verifies file layout, not installation or automatic discovery. One offline discovery smoke test passed; invocation remains unverified.

## Development

See [CONTRIBUTING](CONTRIBUTING.md), [SECURITY](SECURITY.md), and [architecture](docs/ARCHITECTURE.md). Current delivery progress is in [PROJECT_STATUS](PROJECT_STATUS.md). Work is tracked in [TASK_QUEUE](TASK_QUEUE.md). See the [complete usage guide](docs/USAGE.md), [evaluation guide](docs/EVALUATION-GUIDE.md), [public release checklist](docs/PUBLIC-RELEASE-CHECKLIST.md), and [community conduct](CODE_OF_CONDUCT.md).

Licensed under the [MIT License](LICENSE). The license applies to this catalog only; it does not license other Voss products, trademarks, private repositories or hosted services. See [provenance](docs/PROVENANCE.md).
