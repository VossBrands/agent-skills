# Usage guide

Voss Agent Skills is a catalog of reusable, instruction-based workflows for software engineering and quality assurance. Each skill is a complete folder containing `SKILL.md` and any resource files referenced by its instructions. A skill guides an agent; it does not create a new tool, grant permissions, certify a result, or replace accountable human review.

## 1. Choose a skill

| Skill | Use it when | Inputs to prepare | Expected output |
| --- | --- | --- | --- |
| [`pr-review`](../skills/pr-review/SKILL.md) | Reviewing a proposed change for concrete regressions | Base revision, candidate revision, relevant tests and contract | Prioritized findings with location, evidence, impact, correction and test ideas; or no supported findings |
| [`regression-test-engineer`](../skills/regression-test-engineer/SKILL.md) | Reproducing a defect, designing a test and verifying a correction | Reproduction steps, expected contract, existing test runner, safe environment | Minimal regression case, implementation or proposed test, exact observed results and remaining gaps |
| [`security-review`](../skills/security-review/SKILL.md) | Reviewing authorized code or configuration for security defects | Defined repository/revision, trust boundaries and authorized scope | Evidence-based security findings, remediation and validation plan without credentials or sensitive values |
| [`search-readiness-audit`](../skills/search-readiness-audit/SKILL.md) | Checking technical search readiness without promising traffic or rank | Public URLs or local fixtures, intended indexability, canonical and content expectations | Prioritized crawl/indexability/metadata/accessibility findings and clearly separated provider evidence |
| [`release-readiness`](../skills/release-readiness/SKILL.md) | Deciding whether a specific release candidate is ready for review | Candidate revision, docs, release notes, build/test evidence and licensing/provenance | Explicit review verdict, blockers, test evidence boundaries and next actions |

The instructions are designed to be read selectively. Start with one skill, not the entire catalog. Read the selected `SKILL.md` and the reference files it links when they are relevant. The acceptance documents are specifications for evaluation; they are not evidence that every possible use case passed.

## 2. Prerequisites and permissions

- A separately authorized, Agent Skills-compatible host or an agent that can read local Markdown files. This guide documents only Codex project-scoped manual copying. Do not assume other hosts use identical paths, selectors or permissions.
- A local copy of a trusted revision of this catalog, obtained by you or by an authorized operator. Read its release notes and verify its origin before copying. A repository URL alone is not proof of trust.
- A separate target repository you own or are permitted to work in. Prefer a clean disposable fixture or a development branch for the first trial.
- No additional MCP server, API key or package installation is required **by the five skill instruction folders themselves**. The host and the target project may require their own tools, authentication, dependencies and usage allowances. This catalog does not provide those or make host inference free.

Do not paste access tokens, production customer data, deployment credentials, real unpublished vulnerabilities or private account details into example prompts. A skill cannot authorize downloads, installation, network access, purchases, commits, publication, external communication or deployment on your behalf. Configure the host's actual permissions and approval policies independently. A read-only review is usually the safest starting point.

## 3. Add a skill to a Codex project (optional)

Codex's official [Build skills guide](https://developers.openai.com/codex/skills) describes project-scoped discovery under `.agents/skills`. In a Git repository it also describes scanning parent directories up to that repository's root. For predictable project-wide use, copy the chosen folder into the target repository's root `.agents/skills/` directory. This is a local file-copy procedure, not a global installation or a plugin marketplace publication.

**Before copying:** inspect the complete source folder. Only use a trusted local checkout, ensure the folder name matches its `name` metadata and retain all relative resources. Check for a name collision in the host's skill selector, especially if a similarly named skill exists at another scope. Never overwrite a different skill to resolve a collision. If you already have the selected destination, stop and compare versions before updating it deliberately.

### POSIX shell (Linux/macOS)

Replace the two path placeholders with absolute paths to existing directories. Choose exactly one of the listed names, then run the block yourself only if you want the copy:

```sh
set -eu
CATALOG_ROOT='/absolute/path/to/voss-agent-skills'
TARGET_ROOT='/absolute/path/to/your-project'
SKILL='pr-review'

case "$SKILL" in
  pr-review|regression-test-engineer|security-review|search-readiness-audit|release-readiness) ;;
  *) printf '%s\n' 'Unknown skill name; stopped.' >&2; exit 1 ;;
esac
SRC="$CATALOG_ROOT/skills/$SKILL"
test -f "$SRC/SKILL.md" || { echo 'SKILL.md not found; stopped.' >&2; exit 1; }
test -d "$TARGET_ROOT" || { echo 'Target directory not found; stopped.' >&2; exit 1; }
if [ -L "$SRC" ] || [ -n "$(find "$SRC" -type l -print)" ]; then
  echo 'Unexpected symbolic link in source; stopped.' >&2; exit 1
fi
cd "$TARGET_ROOT"
if [ -L .agents ] || [ -L .agents/skills ]; then
  echo 'Unexpected symbolic link in target path; stopped.' >&2; exit 1
fi
mkdir -p .agents/skills
DEST=".agents/skills/$SKILL"
# This deliberately fails if DEST already exists; no overwrite.
mkdir "$DEST"
cp -R "$SRC"/. "$DEST"/
test -f "$DEST/SKILL.md"
printf 'Copied %s into %s\n' "$SKILL" "$DEST"
```

### Windows PowerShell

Use an existing PowerShell session. Replace the absolute path placeholders and select the desired name. The code stops on errors and reserves a new destination directory before copying its contents:

```powershell
$ErrorActionPreference = 'Stop'
$CatalogRoot = 'C:\path\to\voss-agent-skills'
$TargetRoot = 'C:\path\to\your-project'
$Skill = 'pr-review'
$Allowed = @('pr-review','regression-test-engineer','security-review','search-readiness-audit','release-readiness')
if ($Skill -cnotin $Allowed) { throw 'Unknown skill name; stopped.' }
$Source = Join-Path (Join-Path $CatalogRoot 'skills') $Skill
if (-not (Test-Path -LiteralPath (Join-Path $Source 'SKILL.md') -PathType Leaf)) { throw 'SKILL.md not found; stopped.' }
if (-not (Test-Path -LiteralPath $TargetRoot -PathType Container)) { throw 'Target directory not found; stopped.' }

$SourceItem = Get-Item -LiteralPath $Source -Force
if ($SourceItem.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected linked source; stopped.' }
$Linked = Get-ChildItem -LiteralPath $Source -Force -Recurse | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }
if ($Linked) { throw 'Unexpected reparse point in source; stopped.' }

$Agents = Join-Path $TargetRoot '.agents'
$SkillsDir = Join-Path $Agents 'skills'
foreach ($Directory in @($Agents, $SkillsDir)) {
  if (Test-Path -LiteralPath $Directory) {
    $Item = Get-Item -LiteralPath $Directory -Force
    if (-not $Item.PSIsContainer -or ($Item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Unexpected target path; stopped.' }
  } else {
    New-Item -ItemType Directory -Path $Directory | Out-Null
  }
}
$Destination = Join-Path $SkillsDir $Skill
# No -Force: the destination must not exist.
New-Item -ItemType Directory -Path $Destination | Out-Null
Get-ChildItem -LiteralPath $Source -Force | Copy-Item -Destination $Destination -Recurse -ErrorAction Stop
if (-not (Test-Path -LiteralPath (Join-Path $Destination 'SKILL.md') -PathType Leaf)) { throw 'Copy verification failed.' }
Write-Output "Copied $Skill into $Destination"
```

After either procedure, inspect the copied files and ensure any referenced resources are present. A failure can leave a newly created partial folder; inspect it before a deliberate cleanup or retry. The procedure never requests deletion of an existing skill. Adding these files to a version-controlled project creates ordinary local changes; only commit them if that project's owner approves. To use another skill, repeat with its name rather than copying over the first folder.

Expected layout:

```text
your-project/
  .agents/
    skills/
      pr-review/
        SKILL.md
        references/
          acceptance.md
          examples.md (when supplied)
```

The exact reference names differ by skill. Preserve the full source folder rather than copying just `SKILL.md` or mixing resources from different skills.

## 4. Select and invoke the skill

Open Codex in the target repository. The current official host documentation explains that skills may be selected automatically, but explicit selection is useful for reliable testing. In the Codex CLI or IDE, use the `/skills` picker or type `$` and select the desired skill. A compatible ChatGPT surface may use an `@` selector instead; availability depends on its skill discovery mechanism and distribution method. A project copy is not a guarantee of availability in every ChatGPT client.

The following are sample **interactive Codex prompts**, not shell commands. Replace bracketed placeholders with your own scope. Do not enter the `$skill-name` text directly into a shell where it could be interpreted as a shell variable. Use an explicitly selected skill if the picker is available.

### Review a proposed change

> Use $pr-review to review [candidate revision] against [base revision]. The expected behavior is [contract]. Review only, without editing, posting comments, committing, merging or deploying. Cite changed paths and lines, demonstrate each supported defect, suggest a regression case, and distinguish unverified assumptions from evidence.

What to look for: findings tied to the actual difference, severity proportional to impact, concrete reproduction, and no invented defects. If the agent cannot inspect the required revision, it should report the missing evidence instead of assuming review success.

### Reproduce a regression and design verification

> Use $regression-test-engineer for [small reproducible defect]. Inputs: [expected contract and failing scenario]. First identify the project's existing test commands. Use only an authorized local fixture; do not install dependencies or invoke network or production services. Propose a minimal failing regression test, then run the relevant safe tests only if available and explicitly permitted. Report commands, observed counts, failures and skips.

What to look for: a meaningful distinction between baseline failure, corrected behavior and proposed-but-unexecuted tests. A passing test does not imply every path was checked. A missing runner is a blocker, not a passing result.

### Security review

> Use $security-review to inspect [authorized local path or revision] for issues at [trust boundary]. Read-only review, synthetic inputs only. Do not print credentials, exploit a system, install tools or contact external services. Give supported findings, impact, safe fixes, false-positive checks and limitations.

What to look for: a concrete authorization or data-flow defect rather than speculation, proportionate risk, redaction of sensitive values, and an actionable fix. Do not use this workflow to test an unauthorized site or live production target.

### Search readiness

> Use $search-readiness-audit to inspect [local static-site fixtures or approved public URLs]. The intended public pages are [paths]; [paths] are private. Audit only. Do not publish, change directives, request indexing, send analytics or make network requests outside the explicitly approved scope. Separate crawl access, indexing eligibility, actual indexed state, and AI answer citations. Give repeatable checks and evidence limitations.

What to look for: consistent handling of canonical and sitemap signals, access controls, truthful visible and structured content, and no promises of ranking, traffic or AI citations. A 200 response or sitemap entry does not prove indexing, and absence of an optional `llms.txt` file is not a general search-readiness failure.

### Release readiness

> Use $release-readiness to review release candidate [commit or tag]. The intended change is [scope]. Compare the actual code and documented behavior, check licensing and provenance, and separate local, CI and production evidence. Review only. No tag, merge, release, deploy, visibility change or external communication. Return a readiness verdict with blockers and an exact next step.

What to look for: a verdict grounded in the specified candidate, explicit not-run checks, transparent rights and dependency concerns, and no unsupported claim that software is released or deployed. A blocked verdict is a useful result.

## 5. Verify outcomes and avoid common mistakes

| Symptom | What to check |
| --- | --- |
| Skill missing from the selector | Confirm Codex is opened in the intended project, the full folder exists under `.agents/skills`, `SKILL.md` has correct capitalization and metadata, and the host supports project-scoped discovery. Restart the host after file changes if necessary. |
| Duplicate skill names | Inspect selectors and paths. Do not overwrite or delete an existing skill. Choose the known source explicitly or coordinate a versioned update. |
| Skill not selected automatically | Explicitly select it and phrase the task around the expected workflow. Some host versions limit initial skill metadata; automatic selection is not guaranteed. |
| Referenced resource missing | Compare the entire source and destination directory trees; a single copied instruction file may be incomplete. |
| Agent lacks repository, tool or test access | Narrow the scope and provide authorized local evidence or stop at a proposed check. Skill text cannot grant missing access. Do not disable protections or install a tool merely to get a pass. |
| Review output overstates test success | Ask for the exact command, status, checks and evidence artifact; mark what did not run. Report unsupported claims through the project's [security policy](../SECURITY.md) or contribution channels as appropriate. |
| Unexpected modification or outbound action proposed | Stop, inspect host permissions, and explicitly instruct a review-only task with approved scope. Do not accept a tool approval without understanding its effects. |
| Need to update to a new catalog revision | Inspect the proposed revision, back up or compare the existing copy, then update the exact approved project path manually. Never use a bulk overwrite or download-and-execute command. |

## 6. Validation and compatibility

The catalog's validation commands are independent of skill invocation. From the catalog's root, with an existing supported Node.js environment, run:

```sh
npm run validate
npm test
```

These commands use the repository's own structural validator and synthetic regression fixtures; no third-party package installation is required. They test supported metadata and local reference-path rules, not whether every model understands a skill or whether your production environment is correct. See [Project status](../PROJECT_STATUS.md), [Initial evaluation](INITIAL-EVALUATION.md), and [Blind evaluation](BLIND-EVALUATION.md) for exact candidate evidence and limitations. Do not convert an isolated pass into a model accuracy estimate, security certification, cross-host compatibility claim, or deployed-environment result.

### Observed local copy and discovery checks

The documented copy blocks were exercised against separate disposable Windows PowerShell and Linux POSIX-shell project fixtures. On each operating environment, all five skill folders copied successfully. The 14 files in total (3 in PR review, 3 in regression test engineer, 2 in security review, 3 in search readiness audit, and 3 in release readiness) matched their original SHA-256 hashes. Each of the five repeated copy attempts was refused, and destination file paths and hashes remained unchanged. Both test fixtures were cleaned up. No personal/global skill location or host configuration was modified.

A separate offline discovery smoke check on Linux Codex CLI 0.172.0-alpha.2 identified all five skill names in a disposable project. No model inference, live invocation, external call or production action was performed. This demonstrates discovery for that tested host version and fixture, not for every Codex or ChatGPT surface. The sample prompts in this guide remain usage examples; the discovery check does not establish how a model will execute them.

Before relying on a skill for important work, try it in a disposable local project with a known expected result. Confirm the host discovered the intended path, the selected skill produces a result compatible with the stated scope, the evidence is traceable, and restricted actions remain restricted. Compare the result with a deliberately adverse case and a task for which the skill should not be selected. Record the host and version, skill revision and evaluation conditions. Actual invocation may use the host's normal paid or subscription-based model allowance; inspect its current terms and limits before running it.

## 7. Further reading

- [OpenAI: Build skills](https://developers.openai.com/codex/skills) — current authoring, discovery and explicit-selection guidance. Some host behavior depends on version.
- [OpenAI: Skill concepts](https://developers.openai.com/plugins/concepts/skills) — distinction between workflow instructions and controlled tools.
- [OpenAI: Testing Agent Skills Systematically with Evals](https://developers.openai.com/blog/eval-skills) — methodology for testing triggering, process and outcome separately. Its older path examples should not override the current Build skills guide.
- [Contributing](../CONTRIBUTING.md) and [Security](../SECURITY.md) — development and responsible reporting guidance for this catalog.
