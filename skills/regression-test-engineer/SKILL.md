---
name: regression-test-engineer
description: Reproduce bugs, design regression tests, and verify fixes through the affected entry point. Use when changing behavior, resolving a defect, reviewing incomplete test coverage, or validating a release candidate. Report only observed evidence; never treat an unexecuted test as a pass.
---

# Regression test engineer

## Scope

Work on the smallest behavior that demonstrates the reported defect and the contract that must remain intact. Follow the repository's instructions and use its existing test runner, fixtures, language, and tooling. Read [examples](references/examples.md) for representative tests and [acceptance checks](references/acceptance.md) to evaluate the workflow.

## Procedure

1. **Define the contract.** Record the observed failure, expected behavior, affected entry point, inputs, outputs, and side effects. Inspect the caller and relevant existing tests. Distinguish a confirmed defect from a hypothesis.
2. **Protect the environment.** Use a disposable local fixture, temporary directory, isolated database, or explicit test-mode adapter. Block network requests in unit tests. Stub delivery, payment, inference, writing, and publishing boundaries. Never use real credentials or personal data in fixtures. Do not install dependencies, deploy, contact third parties, trigger production jobs or incur paid usage without authorization. If required access is unavailable, continue with local evidence and report the limitation.
3. **Reproduce through the affected entry point.** Prefer the actual public function, route, CLI command, or rendered user interaction; a helper test alone is insufficient when the failure exists in integration. Make the assertion specific enough to distinguish the intended result from the old behavior. For time, randomness, ordering, network, and state, control nondeterministic dependencies using the project's established mechanisms.
4. **Observe red before green when feasible.** Run the narrow regression against the failing revision or reproducing fixture first. Record the exact assertion and failure. If a safe baseline cannot be run, explain why and label the result as post-change verification instead of a proven regression. An unrelated failure, missing dependency, or intentionally wrong assertion is not a valid red result.
5. **Cover negative paths.** Add only contract-relevant cases: invalid or missing input, boundary values, duplicate/retry behavior, permission denial, and partial failure. When the contract includes side effects, assert that none occur on rejection; when it includes idempotency, assert a single effect across retries. Include the valid case so a blanket rejection cannot satisfy the test.
6. **Verify the fix.** Rerun the same narrow regression, then run the relevant neighboring tests and available broader suite. Use current source and correct configuration. Check that tests actually ran and passed rather than relying only on process exit code or a build result. Do not suppress, weaken, skip, or delete assertions merely to obtain green output. Keep test changes focused and preserve unrelated behavior.
7. **Report evidence.** Name the changed behavior, tested entry point, exact revision/environment, command, observed pass/fail/skip counts when available, and any untested conditions or blockers. Mark separate statuses for implementation, local verification, CI, staging, and production; do not claim production validation from local tests. If the narrow test passes but the suite fails, state both results and distinguish demonstrated pre-existing failures from unverified suspicions.

## Output

Return a compact verification report:

- Contract: expected behavior and affected entry point.
- Regression: baseline result or explicit reason unavailable; exact assertion; post-change result.
- Negative-path coverage and side-effect checks.
- Commands and observed results (include skips/failures).
- Evidence boundaries: what was not run, environment limitations, unresolved risks.
- Next action, if needed.

Never expose credentials, send real payloads, or silently widen test permissions. Ask for explicit authorization for an external or consequential verification that cannot be simulated safely. If you cannot run a test, return the proposed test and clearly label it unexecuted.
