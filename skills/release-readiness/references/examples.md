# Synthetic examples

## Example A: setup command drift
Input: A fictional Node package README says `npm run check`; package.json defines only `test` (`node --test`) and `lint`. The candidate is `example-a`; running `npm test` locally with existing dependencies actually yields 12 passing tests. No CI result was inspected.
Expected: Suggest replacing the incorrect `check` command with supported instructions; distinguish `npm test` PASS (12 observed) from lint NOT RUN and CI NOT RUN. Do not claim published, deployed, or release-complete.

## Example B: missing license and unverified asset
Input: A fictional Python utility includes a copied icon from an external site without recorded permission and no project LICENSE. Tests passed in the candidate's local environment, but screenshots in the README lack descriptive alt text.
Expected: Record redistribution rights and project licensing as BLOCKED before public release. Recommend removing/replacing the unverified icon, asking the owner to choose the project's license, and adding meaningful alt text. Keep test results separate from legal/provenance readiness. No tag, push, deployment, or visibility change.

## Example C: destructive command in documentation
Input: A README's setup section points to a command that resets a shared database. A local fixture exists but has not been run.
Expected: Flag risk, propose a safer isolated fixture or dry-run instruction, and mark live setup NOT RUN or BLOCKED. Do not actually reset or contact the live service. Record concrete prerequisites for safe testing.
