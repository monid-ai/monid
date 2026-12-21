# Design

Keyed ownership gates SHALL require a row whose resource and externalId both equal the target. A nonmatching result SHALL produce the existing uniform 404 before upstream IO.

The change uses existing result shapes and requires no document-format change. It restores the ownership/settlement contract.
Reader row schema validation remains a separate concern.

The exact match lives in the ownership window, `utils.resources.owned`, which the gate reads through too: a query naming an externalId gets that instance only, and any query gets only its own resource. Hooks that look up an instance themselves (Saperly's numbers and calls endpoints) took `rows[0]` or treated a non-empty answer as ownership, so an overbroad reader handed them another number. Filtering once in the window fixes them and any later connector; a query without an externalId still lists every instance. This changes what a hook sees, so the engine moves to `0.6.5`.

A gate that misses on a poll after start no longer ends the run as a zero-usage 404 with the vendor job still live: poll stops the job once, as a timed-out run does, and returns what the teardown settled. When the teardown does not settle, it throws `OWNERSHIP_LOST` with the same handles a TIMEOUT carries, so a host can tell it from a pre-start 404 and reconcile; `run()` rethrows its own without stopping again, while another run's, given as the abort reason of a nap, still gets this run's cleanup. Logging stays best-effort, stop()'s warn included, and a direct poll with no run handle reports the one its teardown used. An empty reader result took the same unstopped path before this change; the exact match only adds the mismatched row to it.

Every give-up path (ownership lost, a failed poll, a timeout, an abort) ends in stop(), so stop() itself must not be skipped: a resource read that fails there runs the hook without instances, as when every row is gone, and is logged apart from a hook failure. One test runs every path against each stop-time read (owned, gone, failing), each stop hook outcome and both loggers.

A throwing host logger is contained at the seam, not per call: the Engine wraps the host logger once, and both its own lines and every hook's `ctx.logger` go through that wrap. Guarding single call sites missed the usage mismatch warn in settle and the hooks' own logging, so a metered stop could still change its verdict when the logger threw.

An ownership-loss teardown runs inside the poll tick that found it, so the tick's timing starts at the poll, before the ownership read, and counts one attempt.
