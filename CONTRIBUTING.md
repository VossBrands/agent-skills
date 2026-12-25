# Contributing

Contributions are welcome under the [MIT License](LICENSE). Contribute only material you have the right to share. The catalog is independent of other Voss products.

## Build an original skill

Create a lowercase, hyphenated directory under `skills/` and put `SKILL.md` inside it. The YAML frontmatter must contain a `name` matching the directory and a concise `description` explaining use and scope. For portability, the validator accepts a deliberately small subset of YAML frontmatter; see the architecture document.

Keep the main instructions short and actionable. Add reference files or examples only where they improve decisions. Add executable helpers only if deterministic automation is genuinely necessary, and provide independent tests for them.

## Review checklist

- One defined problem with a distinct activation trigger and exclusions.
- Clear scope and inputs; no implied tools, permissions, costs or external changes.
- Evidence-based workflow and result format; examples use synthetic material.
- Local resource links resolve inside the skill directory.
- Run `npm run validate` and `npm test`. Test any scripts separately in a permitted isolated environment.
- Record observed evidence and limitations, and request independent review before integration.

Follow meaningful Conventional Commits and current project branch rules. No direct main commits or publication.

## How to contribute

1. Search existing issues; describe one problem or new workflow with a fictional, reproducible case. Explain who benefits and what the skill should not do. Do not post personal information, credentials, private content, or undisclosed vulnerabilities.
2. Use a focused branch. For a new skill, create `skills/<lowercase-hyphenated-name>/SKILL.md` with unique trigger-focused metadata, explicit scope, safety boundaries, evidence-based outputs, and relative references. Provide examples and acceptance scenarios using invented data. Keep instructions practical; move details to references. Do not add network access, executables, dependencies, provider integrations, or destructive behavior without a demonstrated need and maintainer review.
3. Run `npm run validate` and `npm test` with Node 22+. Capture actual counts, exceptions, and limitations. Add deterministic regressions for validator changes. For skill changes, document independently exercised positive, negative, and adversarial scenarios. Distinguish manual evaluation, host discovery, invocation, and deployed validation. If a test cannot run, say why.
4. Open a pull request with context, scope, provenance, evidence and risks. Keep the diff focused; follow the applicable license, submit only material you can contribute, preserve required notices, and explain external sources. Review AI-generated material for correctness, provenance and safety. A successful structural test does not approve release.
5. Maintainers may request corrections, scope reduction or additional tests. Disagreements should focus on behavior and evidence. See [community conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md). Security-sensitive reports should not be posted publicly.

Use the [evaluation guide](docs/EVALUATION-GUIDE.md) to design independent cases and record evidence. See the [release checklist](docs/PUBLIC-RELEASE-CHECKLIST.md) for publication requirements.
