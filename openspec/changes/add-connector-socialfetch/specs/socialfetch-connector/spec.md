# socialfetch-connector (delta)

## ADDED Requirements

### Requirement: Social Fetch provider definition
The socialfetch provider SHALL declare name `socialfetch`,
`request.baseUrl` `https://api.socialfetch.dev`, auth
`presets.auth.header("x-api-key")`, a single `default` credit pool
labelled "Social Fetch credits", and a provider level `usage.consolidate`
that charges the `default` pool what `meta.creditsCharged` says and
returns the rest of the payload as the output.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `socialfetch#v1/tiktok/profiles/{handle}`,
  `socialfetch#v1/tiktok/profiles/{handle}/videos`,
  `socialfetch#v2/instagram/profiles/{profile}`,
  `socialfetch#v2/instagram/profiles/{profile}/media`,
  `socialfetch#v1/youtube/channel`,
  `socialfetch#v1/youtube/channels/videos`,
  `socialfetch#v1/twitter/profiles/{handle}` and
  `socialfetch#v1/twitter/profiles/{handle}/tweets` exist

### Requirement: Each run is charged what Social Fetch reports
Every endpoint SHALL charge what the vendor's `meta.creditsCharged` says,
and SHALL remove that field from the output. When the response does not
carry the field, the connector SHALL report no figure rather than zero,
so the charge comes from the endpoint's own model.

#### Scenario: Flat settle
- **WHEN** `socialfetch#v1/twitter/profiles/{handle}` returns 200 with
  `meta.creditsCharged: 1`
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}` and the
  output's `meta` keeps `requestId` and `version` but not `creditsCharged`

#### Scenario: Not found is still charged
- **WHEN** `socialfetch#v1/tiktok/profiles/{handle}` returns 200 with
  `data.lookupStatus: "not_found"` and `meta.creditsCharged: 1`
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 401, 402 or 502
- **THEN** the run completes as provider error data with
  `{credits: {}, evidence: {}}`

### Requirement: Per route models from the vendor's price
Every endpoint except Instagram profile SHALL be PER_CALL at 1 `default`
credit. `socialfetch#v2/instagram/profiles/{profile}` SHALL be a
COMPOSITE of a flat `lookup` (1 credit) and two PER_UNIT `RESULT` lines,
`recent_media` and `about` (1 credit each), whose estimate is 1 when
`include` names that extra and whose evidence is 1 when the response's
`data.recentMedia` or `data.about` is not null.

#### Scenario: Instagram extras estimate
- **WHEN** `socialfetch#v2/instagram/profiles/{profile}` is estimated
  with `include: ["recentMedia", "about"]`
- **THEN** the estimate is `{credits: {default: 3}, evidence: {lookup: 1,
  recent_media: 1, about: 1}}`

#### Scenario: An extra that is not returned is not charged
- **WHEN** the response carries `recentMedia` and a null `about` with
  `meta.creditsCharged: 2`
- **THEN** usage is `{credits: {default: 2}, evidence: {lookup: 1,
  recent_media: 1, about: 0}}` with no mismatch

### Requirement: Faithful input mirrors
Each endpoint's path and query parameters SHALL mirror the vendor's
OpenAPI operation (names, enums and bounds) as strict objects with no
`.default()`. TikTok profile SHALL declare an empty strict query object.
TikTok videos SHALL NOT mirror `hostMedia`. Instagram profile's `include`
SHALL be an array of `recentMedia` and `about`, sent as one comma
separated value.

#### Scenario: Unmirrored surcharge rejected
- **WHEN** a caller passes `hostMedia: true` to
  `socialfetch#v1/tiktok/profiles/{handle}/videos`
- **THEN** the run fails with INVALID_INPUT before any network call

#### Scenario: Include spelling on the wire
- **WHEN** a caller passes `include: ["about", "recentMedia"]`
- **THEN** the request query is `include=about%2CrecentMedia`

#### Scenario: Vendor bounds
- **WHEN** a caller passes `limit: 101` to
  `socialfetch#v1/twitter/profiles/{handle}/tweets`
- **THEN** the run fails with INVALID_INPUT before any network call
