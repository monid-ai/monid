# KookaBox

Linux boxes an agent runs code in, keeps files in and serves apps from. Nine
endpoints over `https://api.kookabox.dev` and one resource, `kookabox/box`. API
docs: https://docs.kookabox.dev

| Endpoint        | KookaBox's route                          | Binding    |
| --------------- | ----------------------------------------- | ---------- |
| `list-images`   | `GET /v1/images`                          |            |
| `create-box`    | `POST /v1/boxes`                          | provisions |
| `get-box`       | `GET /v1/boxes/{id}`                      | reads      |
| `run-command`   | `POST /v1/boxes/{id}/exec`                | uses       |
| `start-program` | `POST /v1/boxes/{id}/programs`            | uses       |
| `read-program`  | `GET /v1/boxes/{id}/programs/{id}/output` | uses       |
| `write-file`    | `POST /v1/boxes/{id}/exec`                | uses       |
| `read-file`     | `POST /v1/boxes/{id}/exec`                | uses       |
| `delete-box`    | none: the resource's `release` deletes    | releases   |

## Billing

Calls are free. A box bills by the second while it is awake. One credit is one
**Australian** dollar, the currency KookaBox bills in. The card shows the price
of 1 vCPU and 1 GB of memory (A$0.0109512 an hour); each box settles at its own
size, from `cost_so_far`.

- `cost_so_far` counts from the box's creation, so the period is a year. A later
  period throws instead of billing the first one again.
- It runs up to a minute behind. `release` stops the box, waits 70 seconds,
  reads the final cost, and then deletes the box. If the delete's answer is
  lost, it looks whether the box is gone and still returns the cost.
- It leaves out disk beyond the account's free part.
- It is `null` for an account that KookaBox doesn't charge yet. Then the meter
  throws, and `release` throws before it deletes the box.
- A box older than a year is released without a reading: its cost holds the
  first period's too.

## Files

KookaBox moves files as raw bytes, and the engine sends JSON and decodes what it
receives. So `write-file` and `read-file` go through the command call. The
content is one quoted shell word and the path an environment variable: nothing
in them can run. A write takes 30,000 characters, and `append` continues a file.

## Not offered

Snapshots, domains, secrets and the balance: KookaBox keeps them for the whole
account, or would hold a user's keys. `created_by` is dropped from every box.
