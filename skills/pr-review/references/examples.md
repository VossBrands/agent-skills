# Synthetic review examples

These self-contained examples use fictional projects. No credentials, production systems, or external services are needed. The expected findings demonstrate the format, not a claim of exhaustive review.

## Example 1 — cross-workspace lookup regression

Assume `workspaceId` is derived only from an authenticated session. An order store supports `find({id, workspaceId})` and returns an order matching every specified field. The API contract is that callers may retrieve only their own workspace's orders.

Candidate patch in `src/orders.js`:

```diff
 function getOrder(store, id, workspaceId) {
-  return store.find({ id, workspaceId });
+  return store.find({ id });
 }
```

Given two records `{id: 'o1', workspaceId: 'a'}` and `{id: 'o2', workspaceId: 'b'}`, the call `getOrder(store, 'o2', 'a')` should not return the second order. The old query matches both fields; the new one only matches `id`. Authentication alone does not prevent a caller from supplying the other order ID.

Expected finding:

**[High] Order lookup no longer enforces workspace isolation**
- Location: `src/orders.js`, changed query in `getOrder`.
- Impact: a caller in workspace A can retrieve an order owned by B if its ID is known.
- Evidence: the input above matches B under the revised store filter; it returned no order using the base logic. This is a deterministic trace from the documented store semantics, not an executed test.
- Suggested fix: keep `workspaceId` in the query; add a negative integration test for the authenticated A-to-B lookup.
- Validation: walkthrough only; no executable repository supplied.

## Example 2 — preserve a real zero value, but avoid a false positive

The configuration contract accepts integer retry limits from 0 to 10 inclusive. `0` deliberately disables retries. Inputs are validated at the only caller; non-numeric values cannot reach the function.

Candidate patch in `src/options.js`:

```diff
 function normalizeOptions(input) {
   const retries = input.retries ?? 3;
-  return { retries };
+  return { retries: retries || 3 };
 }
```

The minimal counterexample `normalizeOptions({retries: 0})` should return `{retries: 0}`; the candidate returns `{retries: 3}` because JavaScript treats zero as falsy. `normalizeOptions({})` returns the default 3 in either version. The validated-only call path contradicts a claim that arbitrary strings or numbers outside the documented range are newly accepted.

Expected finding:

**[Medium] Explicit zero retry limit is replaced by the default**
- Location: `src/options.js`, changed return expression in `normalizeOptions`.
- Impact: a supported option to disable retries no longer works, causing unwanted additional attempts.
- Evidence: `0 || 3` evaluates to `3`; the previous result preserved `0`.
- Suggested fix: return the already normalized `retries`; test zero, missing, and positive values.
- Validation: language-level trace only; no actual repository or test run.

Do not report a separate invalid-input finding after verifying the stated caller validation, or claim that a test suite passed without running it.
