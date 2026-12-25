# Synthetic regression examples

All examples use fictional services, values, and disposable fixtures. Adapt to the target repository's language and test runner; these are specifications, not executed results.

## CLI record export: preserve entries containing commas

**Defect:** `export-orders` emits malformed CSV when a synthetic order label contains a comma. The contract is that exported rows can be parsed back to the original fields.

- Entry point: invoke the real CLI with a temporary input file and output path, using the project's isolated CLI harness.
- Red: fixture has label `Box, medium`; parse output using the existing standards-compliant CSV reader and assert the label is exactly `Box, medium` with the expected column count. The old serializer produces an extra column.
- Green: the same assertion succeeds after quoting is corrected.
- Negative: an invalid input record fails with the documented exit code and does not create an output file; a valid ordinary label still round-trips.
- Evidence: report the command, assertion, exit code, and observed test-run result. No production order records are needed.

## Webhook intake: retries must not create duplicate deliveries

**Defect:** retrying an accepted synthetic event results in two delivery operations. The contract is one durable operation for an authorized event ID, even after repeated requests.

- Entry point: call the application's route via an in-process request harness and isolated database. Replace the downstream delivery adapter with a counter stub.
- Red: send two identical valid signed fixture requests with fictional key material; verify documented HTTP responses, one record, and one downstream delivery. The unfixed behavior increments the counter twice.
- Green: rerun the exact requests and assert one record and one delivery.
- Negative: use the correct event body with a bad signature or missing event ID; expect documented denial and zero records/deliveries. A different valid event remains eligible for delivery.
- Evidence: record test configuration, attempt count, record count, adapter calls, and test runner summary. Never send a real webhook or publish to a live endpoint.
