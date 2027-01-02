# Tasks: add-connector-upload-post

## 1. Provider + category

- [x] 1.1 provider.ts: inline `Apikey` auth, `https://api.upload-post.com`,
      one pool (`default` = US dollars), allowlisted `fromError`
- [x] 1.2 categories.ts: `social-publishing`

## 2. Resource

- [x] 2.1 `upload-post/profile`: free monthly card; verify (404 = inactive);
      release (delete the profile)

## 3. Endpoints (8)

- [x] 3.1 `/create-profile` (PROVISIONS), `/list-profiles` (READS, window
      only), `/release-profile` (RELEASES)
- [x] 3.2 `/connect-account` (48-hour connect link), `/list-accounts`
      (profile's connected accounts with reauth flag)
- [x] 3.3 `/create-post` (video / photos / text routing, reserved-field
      refusal, tenancy tag, async publish, PER_CALL $0.01), `/get-status`
      (tag check), `/cancel-post` (job profile check before DELETE)

## 4. Tests

- [x] 4.1 One `endpoint.test.ts` per endpoint (heygen layout, shared
      `test-data.ts`): happy with the whole `{credits, evidence}` usage,
      Upload-Post's own error as provider data with zero usage, the schema
      gate with passing near twins, plus seeds, window reads, foreign
      profile / post / job refusals, reserved options, publish-now and
      scheduled video. `list-profiles` and `release-profile` never call
      Upload-Post, so they have no provider-error case.
- [x] 4.2 `provider.test.ts`: the profile resource's release and verify ops
- [x] 4.2b Live gate (`UPLOAD_POST_API_KEY`), one per endpoint, asserting
      shape: create-then-release a profile, and refusal probes that cannot
      publish (absent profile, unknown job or status id). Run against
      Upload-Post's staging API: 8/8 green.
- [x] 4.3 ids.lock.json: the 8 endpoint ids and `upload-post/profile`
