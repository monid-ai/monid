# Design: add-connector-tilion

Decision record for the tilion connector (26 endpoints, 1 resource).

## D1 - The browser is an owned resource and no call has a price

Tilion charges for how long a browser is open and how much traffic leaves
through its exit. Neither is known when a call returns: a navigate costs
nothing by itself, and the bytes it caused keep arriving. So every endpoint is
`FREE` and `tilion/browser-session` carries three `reconcileUsage` meters that
read `GET /session/{id}/status`:

- `browser-time`: `seconds * 15 / 3600` credits between `created_at` and
  `closed_at` (or the window end while it is still open). Tilion bills browser
  time per second with no minimum: Monid's real-money drill on Monid's own key
  (2026-12-10, 30, 70 and 130 second sessions) matched the wallet per second,
  and a started-minute meter was off by 70 to 80 percent.
- `egress-premium`: residential + ISP + mobile bytes at 2500 credits per GiB.
- `egress-datacenter`: datacenter bytes at 50 credits per GiB.

The provider declares no credit pool, because no endpoint drains one.

## D2 - Close Browser is a local acknowledgement

`tilion#session/{session_id}` makes no upstream call: it answers 202 and its
`releases` binding marks the session released. The host then runs the
resource's `release` op, the real `DELETE`, exactly once (204, 404 and a 410
with an object `detail` conclude, see D8). This is the pattern of
`saperly#numbers/release` and
`heygen#voices-delete`: teardown lives in one place and stays idempotent.

Consequence, stated in the endpoint notes: once the release is persisted the
session has left the ownership window, so every later call on that id answers
the gate's 404. Tilion's own terminal record (200 on status, 410 on drive
routes, kept one hour) is only reachable for a session that ended by idle
timeout or ttl while still owned.

## D3 - Every session is residential

Tilion's own default is a datacenter exit. The sites this connector is bought
for refuse datacenter addresses, so Open Browser's `toRequest` always sends
`residential: true`. The binding omits `residential` from the input
(`zOpenBrowserBody.omit`), because on Monid's account `residential: false` was
ignored: in Monid's drill (2026-12-10) all nine sessions exited residential,
so a datacenter price would be a promise the session does not keep. The V1
Tilion adaptor leaves it out for the same reason. The seed's `exit_tier` comes
from the response, so the egress meters bill what the session really used.
`proxy_type` offers `residential` and `isp`; mobile is not offered as an
input.

## D4 - Profiles, saved logins and the recordings list are left out

Tilion scopes all three to the account. Monid holds one Tilion key for every
workspace, so a profile attached by name, or a saved login loaded into every
later session of the key, would hand one buyer another buyer's signed-in
state. `open-browser` therefore omits `profile` and `profile_id`, and no
profile, login or recordings-list endpoint is defined. Export Context and
Restore Context move auth state between sessions of the same workspace
instead, both behind the ownership gate.

## D5 - List Browsers is served from the ownership window

`GET /v1/sessions` returns every session of the key, which is every
workspace's. `tilion#sessions` makes no upstream call and lists the owned
rows only.

## D6 - Monid's account stays private

Tilion's error bodies can name the plan, tier, wallet balance and an upgrade
link. Those describe Monid's account, not the buyer's, so `output.fromError`
removes `owner`, `plan`, `tier`, `wallet`, `balance`, `credits`, `required`,
`redeem_url`, `checkout`, `upgrade` and `upgrade_url` at every depth before
digesting the body or passing it on under `raw`. `limit` stays: in a 413
`too_large` it is the caller's own size cap.

Some answers are about Monid's account or key as a whole and are replaced:

- The account 402s (`insufficient_credits`, `quota_exceeded`,
  `premium_egress_exhausted`) and the 403 `account_suspended` answer
  `{error: "provider_unavailable", message, retryable: true}` with no `raw`.
  Relayed, they would tell an agent to top up a wallet that is not its
  user's.
- The refusals of Monid's key answer the same: 401 ("Invalid API key"), a
  missing scope (403), the failed-key throttle (429) and the key's spend
  limit (402). Tilion sends them as a plain string with no slug, and
  `fromError` does not receive the HTTP status, so they are matched on
  "api key", "spend limit", "spending limit" and "credit limit". Tilion does
  not document the spend-limit wording (task 8.6). The phrases carry a space
  so that a URL quoted in a 400 does not match.
- The 429 `rate_limited` is the per-key throttle, shared by every workspace.
  It answers "wait and retry" with `retry_after_seconds` and no `raw`.
- The 429 `concurrency_limit` counts every session of the key, so every
  workspace's. It answers "busy, wait a minute and retry" with no `raw`, and
  List Browsers says the same instead of pointing at the caller's own
  sessions.

`output.fromResponse` drops a top-level `owner` from success bodies (Open
Browser and Browser Status return it) and turns a set `premium_required`
(Read Page, a page only a paid exit reaches) into "residential unlock
unavailable". It stays at the top level, because nested objects can be page
data. The status view drops `owner` the same way. These are the V1 Tilion
adaptor's rules.

## D7 - A meter that cannot read throws; it never bills zero

A non-2xx status read, a record without `egress_bytes_by_tier`, or null
figures in the seconds after a close make the meter throw, so the host settles
on a later read. Returning 0 would silently give the session away.

## D8 - Release reads on both sides of the DELETE, and a 410 is gone only with a record

`release` reads `GET /session/{id}/status`, runs the `DELETE`, then reads the
status again. It returns the three lifetime readings as `settledUsage`, with
the meters' arithmetic: from the closed record when it is complete
(`closed_at` and `egress_bytes_by_tier`), else from the first read. The first
read is needed because Monid's drill once saw the status route answer 404
right after a `DELETE`. The meters read the same route, so every later read
would throw and a session with 30 minutes and 1 GiB of residential traffic
would settle at $0 while Tilion bills $5.015. The V1 adaptor reads before the
`DELETE` for the same reason.

A live record carries `egress_bytes_by_tier`, and in the drill it equalled
the terminal one. Its browser time runs to "now", which is the `Date` header
of the same answer, because a closed-term fn has no clock. The fallback
misses only what the session used between the first read and the `DELETE`. A
failed read never fails the teardown. When neither read gives a full record,
release returns no reading and the host's post-teardown meter settles late.

Tilion answers 410 in three shapes (docs.tilion.dev/account/errors): a
terminal record and `browser_crashed` carry an object `detail` and mean the
browser is gone; a plain-string `detail` means the session's worker is
unreachable and the browser may still run. `verify`, `refresh` and `release`
treat only the object shapes as gone. The plain string throws so the host
retries, instead of marking a running browser inactive or skipping its
`DELETE`.

## D9 - The resource has its own origin

A resource origin may not carry a path (D48), and the provider's `baseUrl`
ends in `/v1`. `tilion/browser-session` therefore sets
`request.baseUrl: "https://back.tilion.dev"`, and its paths already carry
`/v1`.

## Out of scope

`viewport` and `files-upload` (disabled, see their `DISABLED.md`),
bring-your-own proxy, `full_browser` / `kiosk`, and per-workspace scoping of
profiles and saved logins.
