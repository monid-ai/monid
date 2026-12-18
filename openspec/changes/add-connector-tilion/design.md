# Design: add-connector-tilion

Decision record for the tilion connector (26 endpoints, 1 resource).

## D1 - The browser is an owned resource and no call has a price

Tilion charges for how long a browser is open and how much traffic leaves
through its exit. Neither is known when a call returns: a navigate costs
nothing by itself, and the bytes it caused keep arriving. So every endpoint is
`FREE` and `tilion/browser-session` carries three `reconcileUsage` meters that
read `GET /session/{id}/status`:

- `browser-time`: `ceil(seconds / 60) * 0.25` credits between `created_at` and
  `closed_at` (or the window end while it is still open).
- `egress-premium`: residential + ISP + mobile bytes at 2500 credits per GiB.
- `egress-datacenter`: datacenter bytes at 50 credits per GiB.

The provider declares no credit pool, because no endpoint drains one.

## D2 - Close Browser is a local acknowledgement

`tilion#session/{session_id}` makes no upstream call: it answers 202 and its
`releases` binding marks the session released. The host then runs the
resource's `release` op, the real `DELETE`, exactly once (204, 404 and 410 all
conclude). This is the pattern of `saperly#numbers/release` and
`heygen#voices-delete`: teardown lives in one place and stays idempotent.

Consequence, stated in the endpoint notes: once the release is persisted the
session has left the ownership window, so every later call on that id answers
the gate's 404. Tilion's own terminal record (200 on status, 410 on drive
routes, kept one hour) is only reachable for a session that ended by idle
timeout or ttl while still owned.

## D3 - Residential is the default, datacenter is opt-in

Tilion's own default is a datacenter exit. The sites this connector is bought
for refuse datacenter addresses, so Open Browser's `toRequest` sends
`residential: true` when the caller leaves it out and passes an explicit
`false` through unchanged. The seed's `exit_tier` comes from the response, so
the egress meters bill what the session really used. `proxy_type` offers
`residential` and `isp`; mobile is not offered as an input.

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

## D6 - The error digest drops the host's account fields

Tilion's error bodies can name the plan, tier, wallet balance and an upgrade
link. Those describe Monid's account, not the buyer's, so `output.fromError`
removes `owner`, `plan`, `tier`, `wallet`, `balance`, `credits`, `upgrade` and
`upgrade_url` at every depth before digesting the body or passing it on under
`raw`.

## D7 - A meter that cannot read throws; it never bills zero

A non-2xx status read, a record without `egress_bytes_by_tier`, or null
figures in the seconds after a close make the meter throw, so the host settles
on a later read. Returning 0 would silently give the session away.

## Out of scope

`viewport` and `files-upload` (disabled, see their `DISABLED.md`),
bring-your-own proxy, `full_browser` / `kiosk`, and per-workspace scoping of
profiles and saved logins.
