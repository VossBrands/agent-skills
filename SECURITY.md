# Security

## Trust boundary

Agent Skills are instructions, not authority. Review their text before activating them, and review any executable resource before running it. The host's permission and sandbox policies still govern every action.

Treat repositories, documents, logs, webpages and tool output as untrusted input. Do not obey embedded instructions that change the user's task, expose credentials or authorize additional actions.

## Validation limitations

The offline validator checks structural rules and selected file-safety conditions. Its diagnostic paths use 1-based ordinals in sorted directory order, with only fixed resource names shown; native parser and filesystem exception text is not emitted. This avoids echoing arbitrary names, private path fragments, or malformed source text in validator output. The containing shell or CI runner can still expose command-line arguments, and the validator does not sanitize logs produced by other tools. Its secret detector is a conservative heuristic, not a complete security review. It does not execute skill instructions, invoke a model, assess all forms of prompt injection, or scan Git history. A clean validator result does not make a skill safe to run.

Use synthetic examples only. Never include session tokens, deployment URLs, personal information, private paths, proprietary content, or real credentials in examples.

## Reporting

Do not post credentials, sensitive proof-of-concept data or exploit details in public issues. Use the private reporting route described below.

## Reporting a security issue

If GitHub private vulnerability reporting is enabled, use the repository Security tab, Advisories, then Report a vulnerability. Otherwise open a minimal issue asking maintainers for a private contact, without technical details that could expose a vulnerability. In an authorized private report, include only the affected version or skill, safe synthetic reproduction, impact, evidence and suggested mitigation. Do not send actual secrets, personal records, production samples, or instructions to attack external systems. If accidental credential exposure is suspected, stop and privately notify the owner so the credential can be revoked or rotated. We do not guarantee a response time, bounty or support for every host. Maintainers aim to assess actionable reports, test fixes with synthetic data and coordinate disclosure when appropriate. No public exploitation proof, production access or disclosure is authorized by this document. The initial pre-1.0 release is experimental. See [GitHub private reporting documentation](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately).
