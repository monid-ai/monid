# upload-post-connector (delta)

## ADDED Requirements

### Requirement: Upload-Post provider with one pool and allowlisted errors
The upload-post provider SHALL declare name `upload-post`,
`request.baseUrl` `https://api.upload-post.com`, an inline auth inject that
sends `Authorization: Apikey <apiKey>`, timeouts 60 s request / 90 s run, the
single credit pool `default` ("US dollars"), and a provider-level
`output.fromError` that keeps only `message` and `error_code`.

#### Scenario: An upstream error never leaks the pooled account
- **WHEN** `POST /api/uploadposts/users` answers 403 with a body carrying an
  account email
- **THEN** the run SHALL complete as a provider error with zero usage, no
  provisioned resource and no email anywhere in the output

### Requirement: The profile is the owned resource
The connector SHALL declare `upload-post/profile` with a free monthly rate
card. `/create-profile` SHALL provision it under the upstream username
`monid-<run id>` (usernames are unique across the pooled account) with the
caller's name as `display_name` and as the seeded identifier.
`/list-profiles` SHALL be served from the ownership window only, and
`/release-profile` SHALL mark the release. The resource's `release` SHALL
delete the profile (404 counts as released); `verify` SHALL report a 404 as
inactive.

#### Scenario: A foreign profile is refused before any upstream call
- **WHEN** `/connect-account` or `/create-post` names a profile the
  workspace does not own
- **THEN** the run SHALL answer the uniform 404 with zero usage and no
  upstream request

### Requirement: Posts are checked against the gated profile
`/create-post` SHALL publish with `user` set to the gated profile and SHALL
send `X-External-Id: monid:<profile>`. `/get-status` SHALL answer 404 when the
status read's `external_id` differs from that tag. `/cancel-post` SHALL read
`GET /api/uploadposts/schedule/{jobId}` and SHALL answer 404, without the
`DELETE`, when its `profile_username` is not the gated profile.

#### Scenario: Reading another tenant's post
- **WHEN** `/get-status` names a requestId whose status carries another
  profile's tag
- **THEN** the run SHALL answer 404

#### Scenario: Redirecting a post through options
- **WHEN** `/create-post` carries `options.user` (or any other field the
  connector sets)
- **THEN** the run SHALL answer 400 with zero usage and no upstream request

### Requirement: One flat charge per post
`/create-post` SHALL bill PER_CALL $0.01 on any 2xx. Without `scheduledDate`
it SHALL send `async_upload` and return the `requestId`; with it, the
`jobId`. It SHALL route to `/api/upload` when `video` is set,
`/api/upload_photos` when `photos` is set, `/api/upload_text` otherwise, and
SHALL refuse both media kinds at once (400). Every other endpoint SHALL be
FREE.

#### Scenario: Publish a text post now to two networks
- **WHEN** `/create-post` targets `x` and `linkedin` with no `scheduledDate`
- **THEN** usage SHALL be `{credits: {default: 0.01}}` and the output SHALL
  carry `status: "accepted"` and the `requestId`
