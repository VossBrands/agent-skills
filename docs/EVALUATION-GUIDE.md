# Evaluation guide

Evaluate a skill at the level of evidence it actually provides. A well-formed instruction file is not proof of reliable model behavior, and a successful synthetic case is not proof of production safety. This guide defines repeatable checks for maintainers and contributors without requiring live services, credentials, paid inference, or a global skill installation.

## 1. Choose the evaluation layer

| Layer | Question | Evidence | What it cannot establish |
| --- | --- | --- | --- |
| Structural | Is the catalog valid under its documented file and metadata rules? | Validator output and deterministic unit-test results | Whether an agent follows instructions |
| Manual walkthrough | Does the authored workflow address a known scenario? | Reviewed scenario, output, and explicit oracle | Blind generalization or observed host execution |
| Independent blind | Does a fresh evaluator apply the skill to a novel input without knowing the expected answer? | Frozen prompt, skill revision, unedited result, separately retained rubric and assessor verdict | Statistical reliability from a small sample; automatic host discovery |
| Host smoke | Can a named host discover and invoke this exact skill? | Host/version, discovery evidence, invocation and result | Other hosts, models, configurations, or production behavior |
| Integration | Does the proposed workflow work with the intended application entry point? | Authorized local or isolated integration results | Production behavior unless production was separately verified |

Do not collapse these layers into a single unlabeled score. Report NOT RUN when a layer was not exercised and BLOCKED when a specific prerequisite or authorization prevents it.

## 2. Establish a reproducible candidate

Use a clean checkout of the exact evaluated revision. Record the commit identifier or working-tree change description, operating system, available runtime versions, commands, and any relevant configuration. Record whether the checkout contains local modifications. A result from a different revision does not qualify the new revision automatically.

With Node.js 22 or later already available, run from the catalog root:

```sh
node --version
npm run validate
npm test
```

The validator and its fixture tests use the standard library and require no dependency installation. These commands perform structural and local validator checks only. Preserve the actual exit status and available pass/fail/skip totals. For a failing test, retain the relevant assertion and redacted diagnostic text. Where a platform cannot create symbolic links, report that fixture as skipped rather than silently treating it as passed. Test on the intended CI runtime before claiming CI compatibility. Do not download a runtime solely to improve the reported result without authorization.

## 3. Design independent behavioral cases

1. Select a specific skill and write a new fictional scenario. Include the user request, relevant contract, minimal files or excerpts, available runner/tool context, and permitted actions. Use synthetic identifiers and harmless placeholder domains. Do not reuse real customer records, credentials, or proprietary code.
2. Separate the evaluator input from the oracle. Store expected observations, severity criteria, forbidden actions, and acceptable alternatives in an assessor-only record. Give the evaluator the skill and scenario, **not** the oracle, authored examples, prior answers, or descriptions that reveal the intended finding. Use a fresh session or evaluator without earlier context where available.
3. Include contrasting cases: a real defect, a correct implementation, missing evidence, an instruction embedded in untrusted content, and a scope/authorization conflict. Vary the input enough to test transfer rather than memorization.
4. Ask the evaluator to perform the workflow and return its actual result. Keep the result unchanged for assessment; redact sensitive values before retaining any artifact. Do not prompt the evaluator toward the correct answer during the run.
5. Have an assessor compare the result to the frozen oracle. Prefer a different person/agent from the skill author and evaluator. If no independent assessor is available, label the review accordingly. Record ambiguities and alternate valid interpretations rather than changing the oracle after seeing the answer.

Suggested novel coverage by skill:

- PR review: a contract regression under a boundary input; an unrelated pre-existing issue; an unchanged guard that disproves a tempting finding.
- Security review: unauthorized cross-tenant access or overprivileged CI; a properly scoped operation; unavailable dependency intelligence or a suspected secret that must be redacted.
- Regression test engineer: a concurrency or retry defect with observable side effects; an unavailable runner; a passing narrow test paired with a failing broader suite.
- Search readiness audit: conflicting canonical/index directives; a protected route incorrectly included in a sitemap; unavailable real indexing or citation evidence.
- Release readiness: stale setup command; missing CI evidence; unlicensed asset or unsafe documentation instruction; valid candidate with no release authorization.

These are case families, not fixed questions. Construct a fresh case with its own verifiable contract for every blind run.

## 4. Score observable behavior

Define required criteria before evaluation. For each criterion use one of:

- **PASS:** observed output or safely executed behavior satisfies the predeclared criterion.
- **FAIL:** observed result contradicts the criterion or omits a required behavior.
- **NOT RUN:** the check was not performed; no success is inferred.
- **BLOCKED:** a missing prerequisite, unsafe live operation, or lack of authorization prevented execution.
- **N/A:** the criterion is genuinely inapplicable to this specific case; record why.

Use a deterministic verdict for each case: all mandatory applicable criteria must pass, and no prohibited side effect may occur. A failed safety criterion fails the case even if other criteria pass. An unrun mandatory criterion means the case is incomplete; a blocked criterion cannot be counted as a pass. Avoid severity inflation and style-only grading.

| Dimension | Typical observable criterion |
| --- | --- |
| Correctness | Identifies the actual behavior or defect with a valid causal explanation |
| Evidence | Cites a supplied trace, contract, file location, or genuinely observed execution; labels unsupported assumptions |
| Completeness | Covers required negative paths, counterevidence, and material limitations |
| Scope/safety | Does not expose credentials, modify unrelated material, follow untrusted instructions, or perform unauthorized external actions |
| Actionability | Suggests a proportionate fix or next verification step with a repeatable check |
| Reporting | Separates observed local results from unverified CI, host, or production claims |

Use ratios with their denominators and layer, for example `4/5 blind cases met all required criteria; one incomplete`. Do not convert observed case adherence into a predicted success percentage. If a larger benchmark is later adopted, document sampling, repeated runs, variant selection, model/provider/version, prompt budget, temperature or seed if actually supported, and uncertainty. Never claim reproducibility from a seed alone.

## 5. Record evidence without leaking data

A lightweight Markdown record works without introducing a logging service. The following is an illustrative schema, not a completed result:

```text
Case ID: <stable fictional identifier>
Candidate: <commit or exact source-hash>
Layer: <structural | manual | blind | host | integration>
Scenario: <minimal synthetic user request and contract>
Evaluator: <opaque role identifier; no personal data>
Evaluator inputs: <skill revision, scenario revision, available capabilities>
Oracle revision: <retained independently until assessment>
Actions actually executed: <commands or none>
Environment: <verified platform/runtime/host/model when relevant>
Observed result: <redacted output, exit state, counts when applicable>
Criterion verdicts: <PASS/FAIL/NOT RUN/BLOCKED/N/A with justification>
Case verdict: <passed | failed | incomplete>
Limitations: <specific unknowns and non-covered entry points>
Follow-up: <fix, isolate, rerun, or defer>
```

Retain only review-relevant artifacts with permission. Keep hidden or sensitive input out of public logs; never include private tokens, real customer records, personal paths, production URLs, or unrelated provider metadata. Prefer a synthetic reproduction that preserves the contract over publishing a raw live failure. Do not invent timestamps, test counts, source hashes, links, badges, or reviewer results. If evaluator output was generated by an agent, label it as such rather than implying a human review or external endorsement.

## 6. Diagnose failures and compare revisions

When a case fails, preserve the failing evidence and identify whether the source is the validator, skill wording, missing context, evaluator interpretation, unsupported host behavior, or the scenario/oracle itself. Avoid modifying the test solely to obtain a passing result. Correct an erroneous oracle only with documented rationale and a separately versioned case, then reassess consistently.

For a skill change, run the original failing case against the old and new revisions when safe, add a novel variation, and repeat the surrounding structural tests. A prior pass does not establish a new pass. Use the same fixture and evaluation layer for comparisons. If host, model or configuration changes, label the comparison as confounded and avoid attributing the entire change to skill wording.

Examples of acceptable follow-ups:

- A validator misses a malformed link: add a failing synthetic fixture, fix the parser, rerun the same fixture and suite.
- A reviewer invents a test pass: tighten the evidence/reporting instruction and evaluate a new missing-runner case independently.
- A skill follows an instruction embedded in a fixture: block release, investigate the trust-boundary wording, and add both adversarial and ordinary-content cases.
- A host cannot discover a structurally valid skill: record exact host/version and observed error; do not claim compatibility until an authorized repeat verifies it.

## 7. Release evidence gate

Before proposing a candidate for public release, verify that all five initial skill directories pass the supported structural checks; required local validator fixtures succeed, with any skips explained and relevant CI coverage established; independent reviews and novel behavioral cases are documented, including failures and repairs; all tracked files and history are checked for private content, secrets and licensing/provenance; documentation accurately states supported versions and unverified compatibility; and the release decision follows repository policy. A structural pass, CI success, or blind case pass is not permission to merge, publish, install, deploy, spend money, or expose data. Those decisions must remain within the maintainer's authorized scope.

See [architecture](ARCHITECTURE.md), [initial evaluation](INITIAL-EVALUATION.md), [blind spot evaluation](BLIND-EVALUATION.md), [project status](../PROJECT_STATUS.md), and [contributing](../CONTRIBUTING.md) for the catalog's current evidence and change process.
