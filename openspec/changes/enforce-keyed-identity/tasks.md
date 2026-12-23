# Tasks

- [x] Reproduce failure
- [x] Implement focused fix and regression
- [x] Run relevant checks
- [x] Cover the bound row among broader rows and stop's lenient gather
- [x] Stop and settle a job whose ownership is lost after start
- [x] Throw OWNERSHIP_LOST with the handles when that teardown does not settle
- [x] Clean up after another run's OWNERSHIP_LOST, keep stop()'s warn best-effort, and report the handle the teardown used
- [x] Run the stop hook when stop's resource read fails; keep every give-up path's logging best-effort, TIMEOUT included
- [x] Return only the rows a query names from `utils.resources.owned`, and gate through it (engine `0.6.4` → `0.6.5`)
- [x] Drop a failing host logger's lines at the seam, thrown or rejected: the engine's own (the usage mismatch warn included) and the linked hooks' `ctx.logger`
- [x] Count an ownership-loss teardown in the poll tick that found it, and every UNRESOLVED stop in its own tick
- [x] Run the stop hook when stop's read answers the matching row malformed, and report a hook's invalid COMPLETED or UNRESOLVED answer as UNRESOLVED
- [x] Log where an ownership-loss teardown that did not settle left the job
- [x] Run every give-up path against every stop-time read, every teardown ending and every way a host logger fails
- [x] Document the pre-start 404 apart from ownership lost after start
