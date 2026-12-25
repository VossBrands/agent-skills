# Public release checklist

Voss Agent Skills publishes reusable instructions, synthetic examples, and a local structural validator. The public release is a specific reviewed snapshot, not a claim that every agent behaves identically. Keep proprietary Voss products, third-party internal code, production environments, real credentials, and private records out of this repository and its history. A public repository can be copied or forked; moving it back to private does not recover copies. Never release merely because CI passes.

## 1. Freeze the candidate and inventory exposure

- [ ] Record candidate commit, default branch, proposed tag/version, reviewer, date, and intended public contents. Review the complete tracked source, including dotfiles, fixtures, images, examples, manifests, generated assets, and text encoded in binary formats.
- [ ] Inspect all reachable remote branches and tags, the full commit history (including author names/emails and messages), PR descriptions/diffs/comments/attachments/reviews, issue bodies/attachments, discussions, wiki, release notes/assets, Pages or package exposure, Actions logs/artifacts, and reusable workflow references. Confirm no internal hostname, private path, production data, sensitive identifier, proprietary content, credential or hidden configuration appears. Public visibility can expose Actions history as well as current files. Audit results should describe paths/types and remediation without reproducing secrets.
- [ ] Confirm the repository and account scopes are correct; never change visibility of another repository or the organization. Record which surfaces could not be inspected; an unresolved exposure risk blocks release. If secret exposure is suspected, first revoke/rotate the secret through an authorized workflow, stop release, and coordinate appropriate history/cached-reference/fork cleanup. Do not rely on deletion of a current file or switching visibility back.

## 2. Ownership and license

- [ ] Every skill, test, fixture, document, graphic and other artifact is original or has documented redistribution permission. Check imported or copied snippets, dependencies, logos and generated assets separately; preserve applicable notices. Remove unlicensed components instead of silently reusing them. Do not publish any material whose provenance is uncertain.
- [ ] Confirm approved license and legal copyright holder. Use the full standard license exactly, adjusting only its notice placeholders as appropriate. Root README links the license; package metadata and notices agree. Do not retroactively claim ownership of third-party material. The chosen public license covers only this catalog; no license is granted to other Voss repositories, marks, credentials or services.

## 3. Quality and compatibility

- [ ] Offline validator and all unit/regression tests pass on the exact candidate. Record tool/version, script, exit status, passed/failed/skipped counts and environment. Independently review the diff and test at least one fresh positive and negative case per skill, with ambiguous inputs, unsafe side-effect instructions, secret handling, and evidence limitations. A manual agent evaluation is not a runtime compatibility test.
- [ ] Check the supported host's current official skill format. Test read-only discovery in a disposable fixture where feasible; do not equate validator success with automatic discovery, invocation, compatibility across hosts, security or ranking guarantees. Explicitly report every untested capability and any host version used. Publish practical setup, example prompts and troubleshooting without implying permissions or requiring paid calls.
- [ ] Review Markdown links/placeholders, metadata, spelling, commands, accessibility, examples and public copy. Test commands and quote paths on the advertised OS, or label them as examples. Use fictional data; no actual customer names, identities or endpoints. No fabricated metrics, popularity, endorsements, badges, or claim of official endorsement.

## 4. CI and repository configuration

- [ ] Use a minimal `pull_request` validation workflow and GitHub-hosted runner; default token `contents: read`, no secrets in untrusted jobs, no privileged checkout of fork/PR code, no untrusted string interpolation into shell scripts. Pin actions to independently verified full commit SHAs and do not persist checkout credentials; apply explicit timeouts and avoid unnecessary artifacts or self-hosted runners. Review workflow/ref changes before execution.
- [ ] Confirm CI status at the exact candidate commit, read actual steps/logs, and keep any spend cap unchanged. Never enable paid features merely to satisfy a badge. Apply repository-specific protections/rulesets where supported: require status checks and a pull-request path for main, prevent force pushes/deletion, limit token/workflow permissions. Do not invent approvals or require a review from an identity that cannot approve its own PR.
- [ ] Ensure README, CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md, issue/PR templates, CHANGELOG.md, license and release notes are public-safe, internally linked and consistent. Security policy should provide a private reporting route; once public, enable GitHub private vulnerability reporting if available and verify the Report a vulnerability button. Until confirmed, invite a request for a private contact without vulnerability details in an issue. No promised response SLA unless a maintainer can actually sustain it.
- [ ] Verify only intended collaborators/teams and apps have access. No broad organization-wide changes, secrets, deployment workflows, billing permissions or automation integrations are needed for this source catalog. Review public issue/workflow permissions and limit unsolicited external actions.

## 5. Release and verify

- [ ] Resolve all blocking review findings; confirm release authorization, approved license, exact head SHA and CI results. Merge through the reviewed PR path; then verify the default branch contains the expected commit/tree and no unreviewed changes. Re-run or verify main CI. Do not treat a merged branch as publication.
- [ ] Publish only the reviewed repository snapshot after all exposure gates pass. If any private history or metadata cannot safely be exposed, use a separately reviewed clean publication repository with no inherited private history, PRs, Actions logs, or artifacts. Verify public visibility using an unauthenticated view and that other private projects remain private.
- [ ] Prepare a draft release for the exact validated main commit. Use SemVer `v0.1.0` for an initial pre-1.0 version, and note what changed, installation requirements, supported/untested hosts, known limitations and provenance. Publish only the reviewed release/tag; avoid custom artifacts unless validated and necessary. Verify the public release, default branch, license, CI badge (if used), community health/profile and links.
- [ ] Maintain a living changelog, a release issue/PR or other durable evidence trail, and public security/contact instructions. Record exact commit/tag, checks and release link. If a serious defect or leaked material appears, halt promotion, triage safely, issue a fix/advisory as appropriate, and communicate scope truthfully.

## References

- [GitHub: repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)
- [GitHub: sensitive data removal](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
- [GitHub: Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [GitHub: private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository)
- [GitHub: release management](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
- [OSI: MIT](https://opensource.org/license/mit)

This checklist is not evidence that any item is complete. Complete the checks against the actual candidate and keep private operational notes or billing details outside the public release.
