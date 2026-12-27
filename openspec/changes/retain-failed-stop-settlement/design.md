# Design

A failed settlement of a COMPLETED stop outcome SHALL return UNRESOLVED with the previous state, its timing counting the stop, regardless of estimate cadence. A successful settlement SHALL remain COMPLETED.

The change uses existing result shapes and requires no ABI or document-format change. It restores the settlement contract.
Track entry into completed settlement separately from the existing cadence failure rule. Preserve the previous state for host reconciliation; do not fabricate usage or return partial settlement. Void stop and non-cadenced failures before a completed outcome retain their existing behavior (`enforce-keyed-identity` later reports an invalid COMPLETED or UNRESOLVED outcome as UNRESOLVED on every doc). The reason and the warn log say which step failed ("settling the stop's COMPLETED outcome failed" or "lifecycle.stop failed"), so whoever reconciles knows whether the vendor finished the work. Both format the thrown value with describe(), so a value String() cannot convert (Object.create(null)) no longer makes stop() throw.
