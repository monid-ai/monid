# Proposal: add-connector-phron

## Why

Phron Sandboxes are Linux environments for agents that pause with memory,
processes and files kept, billed by the second while they run.

## What Changes

- **connectors/phron**: nine endpoints over `https://api.phron.net` and one
  owned resource, `phron/sandbox`.
- **Category** `virtual-machines`.
- Authentication is OAuth 2.0 client credentials
  (`add-oauth2-client-credentials`).

## Decisions

- **Three types, one endpoint**: the template and `cpu` choose Standard
  Sandbox, Standard Devbox or Performance Devbox; the default stays the
  Standard Sandbox. The card price is the Standard Sandbox's and says so;
  the reconcile bills the vendor's figure, right for every type.
- **One Phron account serves every workspace**, so each Sandbox is an owned
  resource and `requestId` is derived from the run id, never taken from the
  caller.
- **Billing is the vendor's own figure**: one line, reconciled from
  `Sandbox.costToDate` in US dollars. A failed read, another currency or a
  missing figure throws; it never settles 0. A Sandbox lives at most 28
  days, inside the first `MONTH` period, so the figure is that period's
  cumulative meter. Endpoint calls are `FREE`.
- **Create records or deletes its Sandbox, with one gap**: the wait for it to run is
  `lifecycle.poll`, and a failed read is tried again. A run that is out of
  time or cancelled deletes the Sandbox in `stop`, in up to three attempts.
  If all fail on a timeout, `stop` answers what create said, so the resource
  is recorded. The gap is a cancel whose three deletes all fail: the engine
  drops a cancelled run's `stop` result, so that Sandbox is unrecorded and
  is billed until its lifetime ends (`lifetimeSeconds`, one hour unless the
  caller asked for more).
