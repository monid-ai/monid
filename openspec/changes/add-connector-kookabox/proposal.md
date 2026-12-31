# Proposal: add-connector-kookabox

## Why

[KookaBox](https://kookabox.dev) gives an agent its own isolated Linux box: it
runs commands and background programs, keeps files, and serves a web app
through an https link. A box sleeps when nobody uses it and wakes on the next
command, so an idle box costs no running time.

It fits the resource model (`refine-resource-model`, D38-D47) without a new
engine capability: one endpoint provisions the box, others use it, one releases
it, and the cost is the time it was awake.

## What Changes

- **connectors/kookabox**: nine endpoints over `https://api.kookabox.dev`,
  bearer auth: `list-images`, `create-box`, `get-box`, `run-command`,
  `start-program`, `read-program`, `write-file`, `read-file`, `delete-box`.
- **One resource, `kookabox/box`.** `create-box` provisions it, `delete-box`
  releases it, and every other call on a box is gated on owning it.
- **Every call is FREE; the resource carries the bill.** One reconciled meter,
  `box-time`, reads KookaBox's own `cost_so_far`. The pool is **Australian
  dollars**, the currency KookaBox bills in. The card shows 1 vCPU with 1 GB
  of memory, A$0.0109512 an hour (https://kookabox.dev/pricing, captured
  2026-12-31); each box settles at its own size.
- **Release settles.** It stops the box, waits 70 seconds because
  `cost_so_far` runs up to a minute behind, reads the final cost, and then
  deletes the box.
- **The period is a year**, because `cost_so_far` counts from the creation and
  has no time series. A later period throws instead of billing twice.
- **Files go through the command call.** KookaBox moves files as raw bytes, and
  the engine sends JSON. The content is one quoted shell word and the path an
  environment variable, so nothing in them can run.
- **The account stays private.** Refusals about balance, key and limits become
  neutral answers, and `created_by` is dropped from every box.
- **Trial sizes.** `create-box` takes at most 1 vCPU, 1024 MB of memory and
  1024 MB of disk.
- **Category**: a new leaf, `code-sandboxes`.

## Capabilities

- `kookabox-connector`.

## Non-goals

- Snapshots, domains, secrets and the balance: KookaBox keeps them for the whole
  account, or they would hold a user's keys.
- Full Linux boxes (`isolation: "microvm"`), which have another price.
- Streaming output, and input to a running program.

## Before go-live

KookaBox's production API still answers `cost_so_far: null`, because boxes are
free during its open beta. The meter then throws, and `release` returns no
reading. KookaBox has to turn on cost reporting for Monid's account first.

## Impact

New connector tree, 9 endpoint ids and 1 resource id in
`connectors/ids.lock.json`, and one category leaf. No new `Unit`, preset or
hook, and no compiler or engine change.
