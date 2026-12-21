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
- [x] Drop a throwing host logger's lines at the seam: the engine's own, every hook's `ctx.logger`, the usage mismatch warn
- [x] Count an ownership-loss teardown in the poll tick that found it
- [x] Document the pre-start 404 apart from ownership lost after start
