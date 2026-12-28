# Architecture

## ADR-001: Independent source catalog and offline validation

**Status:** accepted for the initial release series.

### Context and requirements

Provide a small collection of original Agent Skills with a clear source structure, deterministic validation, reproducible local tests, and independent review. Preserve ownership boundaries and avoid provider-specific dependencies.

### Alternatives

- A hosted marketplace: more integration work, credentials and cost.
- A shared runtime package: stronger coupling between unrelated skills.
- A source-only catalog with a small offline validator: simplest first deliverable.

### Decision

Use one repository containing `skills/<name>/SKILL.md`, optional local references/examples/assets/scripts, `scripts/` for catalog tooling, `test/` for fixtures, and root engineering documentation. Separate this project from proprietary services. Use standard Node.js APIs and no third-party runtime dependencies.

Validation is deliberately fail-closed for the supported metadata subset: YAML frontmatter containing simple scalar name and description; optional license, compatibility, allowed-tools and metadata map. Use quoted scalars or folded/literal blocks for descriptions containing punctuation. The validator is a project-level structural gate, not a general YAML parser. Use inline relative Markdown resource links within a skill. Links in indented paragraph and nested list continuations remain subject to validation: indentation alone does not imply a code block. The validator omits unambiguous standalone indented code at block boundaries and conservatively checks ambiguous indented lines. Put literal link-shaped examples in top-level fenced code blocks to avoid ambiguity. Reference-style link definitions are outside the supported grammar; show literal definition examples inside fenced code blocks. Plain YAML scalars cannot end with a colon or begin with a backtick; quote such strings. Fence closers use the matching delimiter (at least the opening length) followed only by whitespace. Symlinks and credential-like filenames are rejected. Limit file sizes and reject unsupported frontmatter structures rather than silently interpreting them.

### Security implications

The validator reads input as data, never executes skill code, opens network connections, or invokes AI. Local fixture tests do not certify semantic behavior. Independently test any executable skill helper and review prompt injection, secrets, provenance, and repository history before release.

### Cost implications

Local validation uses an existing Node installation. No package installation or third-party inference is required. Hosted CI is optional and should run under the repository owner's approved resource limits; no custom paid services required.

The read-only CI follows a Node 22, Ubuntu, five-minute baseline. Official release commits are pinned to avoid mutable references: [checkout 7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) (3d3c42e5aac5ba805825da76410c181273ba90b1) and [setup-node 7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) (8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce). Both release pages identified GitHub-verified commits and both action manifests specify Node 24 for the action runtime; the project test runtime remains Node 22. Repository credentials are not persisted and package-manager caching is disabled. Hosted execution must still be verified against the candidate.

### Trade-offs

A restricted frontmatter grammar avoids a dependency but does not accept all valid YAML. The validator explicitly names its supported subset; broaden it only when a demonstrated skill needs additional syntax. Runtime compatibility is a separate gate.

### Validation criteria

- Every skill has matching valid metadata and nonempty instructions.
- Malformed metadata, unsafe path references and symlinks, missing resources, credential-like artifacts, and incomplete placeholders fail deterministically.
- All tests run offline; any independent semantic tests and hosted checks are documented separately.
- Release requires an approved license, original material, clean history, verified CI, and owner approval.
