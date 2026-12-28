# Tilion

A stealth cloud Chrome that an agent opens as an owned resource and drives over
plain HTTP, or attaches to over CDP or Playwright. 26 public endpoints and one
resource, `tilion/browser-session`, all under the `browser-automation` category.

| Group      | Endpoint ids                                                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Session    | `session`, `session/{session_id}`, `session/{session_id}/status`, `sessions`, `regions`, `session/{session_id}/connect`, `session/{session_id}/view-token`, `session/{session_id}/rotate-ip`                  |
| Drive      | `session/{session_id}/navigate`, `.../act`, `.../elements`, `.../screenshot`, `.../tabs`, `.../tabs/open`, `.../tabs/{tab_id}`, `.../request`, `.../context`, `.../context/restore`, `.../recording/{action}` |
| Files      | `session/{session_id}/downloads`, `.../downloads/{name}`, `.../files`, `.../files/fetch`                                                                                                                      |
| Challenges | `extract`, `solve`, `agent/solve-press-and-hold`                                                                                                                                                              |

Every id is prefixed `tilion#`. The upstream is `https://back.tilion.dev/v1`
with a Bearer key held by the host.

## Session lifecycle

`tilion#session` (`POST /v1/session`) provisions the resource and seeds it with
`session_id`, `created_at`, `region`, `exit_tier` and `persona`. Every other
session route `uses` it, keyed on the same `session_id` that goes on the wire,
so a foreign or unknown id answers a uniform 404 before any upstream call.
`tilion#sessions` is served from the ownership window and never lists the shared
key's other sessions.

`tilion#session/{session_id}` is a local acknowledgement; the resource's
`release` op reads the record, runs the `DELETE` (204, 404 and a 410 with an
object `detail` conclude), reads the record again and returns the final readings
as `settledUsage`. `verify` reads `GET /v1/session/{id}/status`. A 410 whose
`detail` is a plain string (the session's worker is unreachable, the browser may
still run) throws in every op, so the host retries. The resource's own origin is
`https://back.tilion.dev` and its paths carry `/v1`, because a resource origin
may not have a path. A session also ends after `idle_timeout` seconds without a
drive call (default 300) or at its `ttl` (default 3600, maximum 604800). Drive
calls reset the idle clock; reads do not.

## Inputs and wire mapping

Open Browser always sends `residential: true`, and `residential` is not an
input: in Monid's real-money drill (2026-12-10) Monid's account ignored
`residential: false` and every session exited residential. `proxy_type` can
still pick `isp`. Optional inputs are Tilion's own, among them `region`, `geo`
(country, state, city or ZIP), `mode`, `ttl`, `idle_timeout`, `persona`,
`device_class`, `site`, `stealth`, `start_url`, `block_ads` and `record`.
Unknown keys are rejected.

`act` takes one action per call: `click`, `type`, `fill`, `press`, `scroll`,
`hover`, `right_click`, `drag`, `set_range`, `set_clipboard`, `wait_for`. Target
by `selector` or by visible `text`; `elements` returns selectors that resolve
and never returns input values. `request` sends an HTTP call from the page with
its cookies, TLS fingerprint and exit IP (10 MiB response cap). `context`
exports cookies and storage; `context/restore` applies them in another session
of the same workspace.

One drive runs at a time. A second drive waits about 3 s, then answers 409
`session_busy`. While a CDP or Playwright client is attached, HTTP drives answer
409 `session_driven_by_client`; reads still work.

## Billing

Every call is FREE. Usage settles on the resource in Tilion credits (1 credit =
$0.002; the broker converts):

| Line                | Rate                                      | Read from                                         |
| ------------------- | ----------------------------------------- | ------------------------------------------------- |
| `browser-time`      | 15 credits per 3600 seconds ($0.03/h)     | `created_at`, `closed_at` on the status record    |
| `egress-premium`    | 2500 credits per GiB ($5), about 2.44/MiB | `egress_bytes_by_tier` isp + residential + mobile |
| `egress-datacenter` | 50 credits per GiB ($0.10)                | `egress_bytes_by_tier.datacenter`                 |

Browser time is counted per second with no minimum: Monid's drill found Tilion
bills it that way, and a started-minute meter overcharged short sessions by 70
to 80 percent. The period is one week from creation, longer than the 7-day ttl
cap, so a session's lifetime bytes settle once; a window that starts a day or
more after `created_at` answers 0. A non-2xx status read, a record without
`egress_bytes_by_tier`, or null figures in the seconds after close throw, so the
host settles late instead of billing 0. `release` returns the closed record's
readings as `settledUsage` when that record is complete right after the
`DELETE`; when it is not (404, cleanup still writing), it returns the reading it
took just before the `DELETE`, with browser time up to that answer's `Date`
header. Only when neither read works does the host's post-teardown meter settle
the session.

Tilion bills as egress every byte it delivers: pages, requests, CDP traffic,
screenshots, the live view stream and downloads (downloads at the datacenter
rate). The docs do not say whether screenshot, live view and download bytes
appear in `egress_bytes_by_tier`; this needs a check on Monid's key before
launch.

## Error shape

Tilion answers non-2xx with `{detail}` as a string, an `{error, message}` object
or a 422 list. `output.fromError` digests all three into
`{error, message, retryable?, raw}` and drops owner, plan, tier, wallet,
balance, credit, required, redeem, checkout and upgrade fields so buyers never
see the host's account. The account 402s (`insufficient_credits`,
`quota_exceeded`, `premium_egress_exhausted`), a 403 `account_suspended` and the
plain-string refusals of Monid's key (401, a missing scope, the key's spend
limit) answer a neutral `provider_unavailable` with no raw body. The 429s
`concurrency_limit` and `rate_limited` count every workspace on the shared key
and answer "busy, wait and retry" without the limit. `output.fromResponse` drops
`owner` from success bodies and turns a set `premium_required` into "residential
unlock unavailable". An ended session answers 410 with its terminal record,
digested as `session_ended`.

## Not offered

- Saved logins and browser profiles: Tilion scopes them to the account, and
  loads saved logins into every later session of the key, so one workspace's
  login would reach another's browser.
- The account-wide recordings list.
- `viewport` and `files-upload` are defined but disabled
  (`endpoint.disabled.ts`, see each folder's `DISABLED.md`).

## Fixtures and checks

Most fixtures are scrubbed captures from live runs on 2026-12-07 and 2026-12-08;
the rest are prefixed `synthetic-` and say so. Replay tests make no network
call.

```bash
deno test --allow-read --allow-env --allow-write connectors/tilion/
deno check connectors/tilion
deno task compiler:compile
deno task version:check
deno lint connectors/tilion
deno fmt --check connectors/tilion
```
