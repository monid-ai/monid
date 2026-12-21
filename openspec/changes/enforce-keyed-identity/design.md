# Design

Keyed ownership gates SHALL require a row whose resource and externalId both equal the target. A nonmatching result SHALL produce the existing uniform 404 before upstream IO.

The change uses existing result shapes and requires no ABI or document-format change. It restores the ownership/settlement contract.
Reader row schema validation and keyless enumeration remain separate concerns.

A gate that misses on a poll after start no longer ends the run as a zero-usage 404 with the vendor job still live: poll stops the job once, as a timed-out run does, and returns what the teardown settled. When the teardown does not settle, it throws `OWNERSHIP_LOST` with the same handles a TIMEOUT carries, so a host can tell it from a pre-start 404 and reconcile; `run()` rethrows its own without stopping again, while another run's, given as the abort reason of a nap, still gets this run's cleanup. Logging stays best-effort, stop()'s warn included, and a direct poll with no run handle reports the one its teardown used. An empty reader result took the same unstopped path before this change; the exact match only adds the mismatched row to it.
