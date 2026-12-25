# Project status

## Initial release series (v0.1)

Five original instruction skills, an offline validator, synthetic examples, and community documentation form the initial catalog. See the [README](README.md) for scope and [architecture](docs/ARCHITECTURE.md) for design boundaries.

## Verification evidence

- Five skill folders passed the catalog validator, and all 15 validator tests passed in a Linux local environment with Node 24.24.0. On Windows, 14 passed and the symlink fixture was skipped because symlinks were unavailable.
- Five folders passed the existing official Codex skill creator format validator. Offline repository-scoped discovery succeeded for all five using Codex CLI 0.172.0-alpha.2 on Linux, with no model invocation.
- 37 authored acceptance scenarios were reviewed manually; five further independent blind synthetic cases met their predeclared criteria. These are small, bounded evaluations, not claims of statistical model performance or deployment reliability.
- The source catalog has no model API, secrets, third-party runtime dependencies or hosted infrastructure. Exact CI status for this repository is visible in GitHub Actions; inspect the corresponding commit before relying on the result.

See [initial evaluation](docs/INITIAL-EVALUATION.md), [blind evaluation](docs/BLIND-EVALUATION.md), and [evaluation guide](docs/EVALUATION-GUIDE.md).

## Remaining work

- Broader blind, adversarial and versioned regression coverage.
- Actual model invocation and compatibility verification on additional supported host versions and clients, with explicit permission and evidence.
- Continue improving accessibility, contributor experience, and documentation; do not promise integrations or performance before verification.
