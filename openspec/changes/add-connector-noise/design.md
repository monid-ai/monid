# Design: noise connector

## D1: Keyless auth

Noise's public reads take no key and no account: its OpenAPI spec declares
no security on any of them, and nothing Noise issues would go in a header.
The compiler requires `auth.inject` to resolve, and the default credential
shape `{apiKey: non-empty}` would fail every run with `MISSING_CREDENTIAL`.
So the provider declares:

- `auth.inject: ({ data }) => data.request` — a no-op; the request egresses
  bare, so no credential can reach Noise even if one is configured;
- `auth.credentials: z.object({})` — nothing required and no field, so
  the public credential schema advertises no key. The object is not
  strict, so a stray `NOISE_API_KEY` still validates, and the no-op inject
  keeps it from egressing. The live tests do not depend on the shape:
  `liveSkip("noise")` reads `NOISE_API_KEY` (the engine's default field
  list is `["apiKey"]`), so setting it to any value opens them.

No engine, compiler or schema change. If Noise issues Monid a partner key,
this becomes `presets.auth.header(<name>)` with the default credential
shape, and the endpoints do not change.

Keenable's D1 declined a vendor's keyless `/public` twins because a keyed
path to the same operations existed, with its own rate-limit identity.
Noise has no keyed path today, so the choice here is keyless or nothing.
The only precedent for this construct is PR #191 (rheono), still open.

Open for the maintainers: whether the hosted credential broker resolves a
provider whose credential shape has no required field. This repo cannot
test that.

## D2: Shared rate limit

Noise limits each calling address with two limiters. The general one
advertises itself in RateLimit-* headers and answers 429 `rate_limited`
with Retry-After: full transcripts 120 calls a minute, everything else
3000, search and the speaker lookup 30. That 30 is not the limit callers
hit first. Search and the speaker lookup share one search budget, Noise's
`searches_per_minute` setting (20 by default, a fixed one-minute window
per address), which answers 429 `transcripts.slow_down` with no
Retry-After, before the advertised 30 is reached; prod answered 429 on
the 10th call of a burst. Hosted calls leave from Monid's servers, so
every Monid caller shares those budgets, and under real load search would
answer 429s. The provider notes say so and give the budgets. The fix is
vendor-side and needs nothing here beyond the D1 swap: a partner key that
Noise rate-limits per key, or an allowlisted limit for Monid's egress
addresses (task 3.4 also aligns the advertised headers with the search
budget).

## D3: Show and episode strip

`shows/{slug}` and `episodes/{id}` answer in the spec's `World` schema,
the state Noise's web app runs on. A public read needs `data.shows` and
`data.episodes`. The rest of `World` (`users`, `memberships`,
`notifications`, `campaigns`, `items`, `history`, `queue` and more) is app
state, and a few fields on the show and its episodes are keyed by listener
ids: a show's `topFans` and an episode's `ratings`, `favoriteIds`,
`shoutoutIds`, `used` and `suggested`.

These fields are documented, which would normally make them customer data
a connector must not strip. Here the vendor is the submitter and states
that a public read is not meant to carry them. The fix belongs at the
source: Noise's backend stops sending them and its spec drops them
(tasks 3.1). Until then one shared `output.fromResponse` keeps the envelope, the shows minus
`topFans` and the episodes minus the five listener-keyed fields
(`ratingAvg` and `ratingCount` stay). It removes them by name on each row,
not with `utils.json.omit`, which would remove a matching key at any
depth. Once Noise stops sending them, the strip is a no-op on those
fields and can be reduced to the `World` pick.
