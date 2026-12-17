# Tasks: add-connector-heygen

## 1. Decisions (owner, 2026-12-01)

Confirmed by the owner on 2026-12-01 against the 2026-11-26 scope review
and its 2026-12-01 recheck. If an answer changes later, amend the
proposal, the design and the spec in the same commit.

- [x] 1.1 Scope is ten of v1's sixteen endpoints plus the voice
      resource. The four promotion variants are not ported (they ended
      2026-11-30)
- [x] 1.2 The two Avatar 6 endpoints stay in monid-services until the
      engine can measure a media file's duration (design D1)
- [x] 1.3 The first cut matches v1's surface; what HeyGen added since is
      listed in the proposal's Non-goals and left for later changes
- [x] 1.4 Where v1 has drifted from the vendor, the port follows the
      vendor as it is today: the reference-video hold (design D6) and the
      copy about the signed `video_url`, the public list's order and the
      shared reference budget
- [x] 1.5 All ten docs pin `endpoint:` to their v1 identity, and the
      input is HeyGen's wire shape: query and path parameters are not
      moved into a body as v1 had them (design D2)
- [x] 1.6 The doc carries HeyGen's list rates only; Decision is written
      at the rates in force from 2026-12-01 ($0.09 and $0.14 per 1M
      input tokens), marked unverified (design D10)
- [x] 1.7 Decision is in the first cut with synthetic fixtures;
      `decision-models` is added to `connectors/categories.ts`
- [x] 1.8 v1's billing stamps on the output are not carried (design D7)
- [x] 1.9 Fixtures are recorded with a paid key supplied as
      `HEYGEN_CREDENTIALS_API_KEY`; without one they ship with the
      `synthetic-` prefix and 9.1 stays open
- [x] 1.10 (2026-12-02) The voice gate reads the one voice by id and
      knows a Monid clone by its upstream name, not by paging the public
      list; `voices/clone` names voices `monid-<run id>` (design D3, D5;
      section 10)

## 2. Drill the vendor surface

- [x] 2.1 Read the published OpenAPI
      (`https://developers.heygen.com/openapi/external-api.json`,
      2026-12-01): 202 operations, 16 under `/v3/models`, host
      `https://api.heygen.com`, `X-Api-Key` header. Decision
      (`POST /v3/models/decisions`) is not in it; its contract is the
      field table and limits of
      `https://developers.heygen.com/docs/models/heygen-decision`
- [x] 2.2 Diff the request schemas of the eight operations behind the
      ten endpoints against v1's defs, field by field. Carried: every
      field v1 offered, with HeyGen's current bounds. Not carried, with
      the reason beside each mirror: `asset_id` / `base64` assets,
      `callback_url`, `callback_id`, `end_user_id`, `end_image`,
      image-to-video `aspect_ratio`, the speech controls,
      `output_format`, `previous_request_ids` / `next_request_ids`,
      speech-to-speech `model_id`, clone `mode` and vendor `name`, the
      `type` and filter parameters of the voice list
- [x] 2.3 Note where the vendor contradicts itself: `prompt` is 16,000
      characters in the OpenAPI and 32,000 in the Video guide (the mirror
      takes 16,000); reference-to-video needs "an image or a video" in
      the guide and "an image, video, or audio" in the API reference (not
      gated locally, design D4); the speech-to-speech page asks for a
      voice "in your workspace" while v1's paid runs used public voices
      (the gate admits both, 9.4)
- [x] 2.4 Read the error envelope
      (`{error: {code, message, param, doc_url, request_id}}`) and the
      documented 404 of `GET voices/{voice_id}` (`voice_not_found`), the
      body the gate answers with
- [x] 2.5 Open every `docsUrl` and keep only URLs that answer 200
      without a redirect (2026-12-01). v1's two `/reference/...` links
      redirect; the docs use `/docs/reference/...`
- [ ] 2.6 Read HeyGen's price table (`platform.heygen.com/pricing`,
      sign-in required) against the table in `provider.test.ts`. Not
      done: no account was available to this port (design D10)

## 3. Provider and resource

- [x] 3.1 `connectors/categories.ts`: `decision-models`
- [x] 3.2 `provider.ts`: header auth, baseUrl, v1's timeouts, ONE pool
      (`default`, US dollars), the `data` unwrap as
      `output.fromResponse`; no consolidate, no lifecycle
- [x] 3.3 `schema/common.ts`: the https-only media URL, the URL asset,
      the voice id
- [x] 3.4 `schema/voice-gate.ts`: the shared start of the three gated
      endpoints (design D3)
- [x] 3.5 `schema/video.ts`: the shared video fields, the clip card with
      its estimate and evidence, the submit and the poll
- [x] 3.6 `resources/voice/resource.ts`: free card, `verify`, `release`

## 4. Endpoints (10)

- [x] 4.1 text-to-video, image-to-video: the clip card; constants
      defaulted, `resolution` required, `duration` defaulted
- [x] 4.2 reference-to-video: its own card, estimate (the 15-second
      shared reference budget) and evidence
- [x] 4.3 text-to-speech: two SECOND lines by model (CHARACTER until
      14.2); keyless `uses`
- [x] 4.4 speech-to-speech: PER_UNIT SECOND; keyless `uses`
- [x] 4.5 voices: declarative, `limit` and `token` in `queryParams`,
      `type=public` added in `toRequest`
- [x] 4.6 voices/get: `voice_id` in `pathParams`, keyless `reads`, the
      gate
- [x] 4.7 voices/clone: `provisions` + seed; the caller's `name` at the
      binding, removed before the wire
- [x] 4.8 voices/delete: `voice_id` in `pathParams`, keyed `releases`,
      local acknowledgement
- [x] 4.9 decision: declarative, two TOKEN lines by model, the token
      ceiling as estimate

## 5. Verify the shape

- [x] 5.1 `deno task compiler:compile` twice: byte-identical
- [x] 5.2 Inspect the ten compiled docs: `propertyNames`,
      `minProperties` / `maxProperties`, the `anyOf` of `duration`,
      `maxDurationSeconds`, the https pattern, and the strict query and
      path schemas of the three voice reads all reach the compiled JSON
      Schema
- [x] 5.3 fnTable: the three gated docs share one start; the three video
      docs share one start and one poll; text-to-video and image-to-video
      share one estimate and one evidence
- [x] 5.4 `deno task engine:estimate` on text-to-video, reference-to-video
      and decision. The script loads a doc without an ownership window,
      so it cannot load text-to-speech or speech-to-speech
      (`NO_RESOURCE_READER`, as for any doc with a resource binding);
      their estimates are asserted in the endpoint tests instead

## 6. Fixtures

- [x] 6.1 Sixteen provider-level chains, all `synthetic-`: the video run
      (completed, long, with reference seconds, failed, refused at
      submit), speech (owned voice, public voice through one read by id,
      not ready), the voice list page, a voice read, a clone accepted and
      refused, Decision answered and refused, the read of another
      workspace's clone, and the resource's verify and release (the three
      gate chains were rewritten in 10.3)
- [x] 6.2 No secret, no request header, no real media URL and no real
      workspace id in any of them; the only real identifiers are two
      public voice ids from HeyGen's public list

## 7. Tests

- [x] 7.1 `provider.test.ts`: the ids against the literal rate table;
      host, header, pool, every line's amount and `every: 1`; v1's time
      budgets; which docs share which fn; the copy rules
- [x] 7.2 `provider.test.ts`, the wire (a fetch that records what the
      engine sends): the pinned video body and its key; the
      speech-to-speech key and its absence on text-to-speech; the voice
      list's query with and without paging and the refusal of `type`;
      the clone body; Decision's default model; no request on delete
- [x] 7.3 `provider.test.ts`, the gate on all three gated ids: owned,
      public (one read by id), another workspace's clone under each of
      the three marks, an id HeyGen does not have, and a failed read;
      the marks' near twins pass; on the two speech ids, a stray path
      parameter is not the id that is checked (rewritten in 10.3)
- [x] 7.4 One `endpoint.test.ts` per endpoint: the happy settle with
      `usage` compared whole, a provider error with empty usage, the
      schema gate with passing near twins, and the estimate where the doc
      has one
- [x] 7.5 `resources/voice/resource.test.ts`: the card, verify (active,
      404, FAILED, a failed read throws), release (200, 404, 410
      conclude; anything else throws)
- [x] 7.6 Live tests gated on `liveSkip("heygen")` for voices,
      voices/get, text-to-speech, text-to-video and decision. None for
      image-to-video, reference-to-video, speech-to-speech and
      voices/clone, which need caller-supplied public media, nor for
      voices/delete, which sends nothing
- [x] 7.7 Red checks: 39 single-line mutations of the connector (a rate,
      the long-clip threshold, the poll's two keep-polling branches, each
      idempotency key, the `type=public` pin, each arm of the gate and
      where it reads the id, the reference hold, the free image
      allowance, each model default, the clone's name, the unwrap, the
      Decision reads and context cap, the resource's verdicts, the
      strictness and id pattern of each query and path schema, a keyed
      read, the delete's key and status, three schema bounds) each turn
      the suite red. Two of them, an unkeyed or body-keyed `releases`,
      are refused when the doc is defined or compiled, before any test
      runs

## 8. Wiring and verification

- [x] 8.1 `connectors/ids.lock.json`: the ten endpoint ids and the
      resource id, added by hand in sorted position. `ids:check --update`
      would also rewrite other providers' entries the lock has drifted
      from, which is not this change's to do
- [x] 8.2 fmt (the change's own files), lint, check, test,
      double-compile, `deno task version:check`
- [x] 8.3 No engine, shared, config or `ENGINE_VERSION` change

## 9. Follow-ups

- [ ] 9.1 With a key: replace the synthetic chains through
      `deno task record` and run `deno task test:live`
- [ ] 9.2 Superseded by 11.3: the rates changed on 2026-12-02, so the
      receipts are taken against the new card
- [ ] 9.3 Decision has no per-request charge in `GET /v3/requests`.
      Confirm the two rates against HeyGen's usage page or with HeyGen
- [x] 9.4 With a key (2026-12-01): speech-to-speech accepts a public
      voice; the copy stands
- [x] 9.5a With a key (2026-12-01): 2,654 public voices at 50 a page,
      54 reads and 47 seconds for an id not on the list. Answered by
      section 10: the gate no longer reads the list
- [ ] 9.5b How long a signed `video_url` stays valid
- [ ] 9.6 Whether text-to-speech audio tags (`[laughs]`) and IPA markup
      count as billed characters. A caller can write them today
- [x] 9.7 A keyed video submit that is retried while the first attempt
      is still in flight answers 409 `request_in_progress`, which was
      relayed as data and ended the run while the job went on. v1 behaves
      the same. Decided in the review of PR #309: the run stays open and
      the poll sends the submit again (12.1)
- [ ] 9.8 Hosted, before this connector carries traffic: a broker rate
      card row for HeyGen; the mapping of existing v1 voices to
      `heygen/voice` (design D9); when a released voice is deleted
      upstream; whether the speech endpoints run synchronously; where a
      Decision output past 256 KB goes; ISO timestamps in Decision input
- [ ] 9.9 The engine capability Avatar 6 waits for (design D1)
- [ ] 9.10 The vendor additions of the proposal's Non-goals, one change
      each

## 10. Voice gate by name mark (2026-12-02, decision 1.10)

- [x] 10.1 Drill (live, company workspace, 2026-12-01): 2,654 public
      voices, 54 pages; the workspace's 57 clones all carry a ULID name
      (54 ACTIVE, 3 FAILED), no other name; a new clone named
      `monid-probe-<uuid>` reads back by id with that name at once
      (`PENDING`, `ACTIVE` after about 5 s); after its delete the read is
      404 at once. None of the public names is ULID-shaped, UUID-shaped
      or starts with `monid`
- [x] 10.2 `schema/voice-gate.ts`: owned passes with no read; otherwise
      one `GET /v3/models/audio/voices/{id}`; a non-2xx (HeyGen's 404
      included) relayed; a `monid-` or ULID name answers the 404; any
      other name passes, and for voices/get the read is the answer.
      `voices/clone` sends `name: "monid-<run id>"`
- [x] 10.3 Fixtures `synthetic-voice-read`, `synthetic-voice-not-public`
      and `synthetic-speech-public-voice` rewritten to the one-read
      chain. `provider.test.ts`: the gate section rewritten (7.3), and
      the clone's wire name
- [x] 10.4a Red checks: 14 single-line mutations (each mark dropped,
      the prefix without its dash or matched anywhere, the ULID pattern
      case-insensitive, unanchored or with any letter, the clone verdict
      passing, voices/get reading twice, the id read from whichever
      place has one, HeyGen's 404 or a failed read passing, ownership not
      asked, the clone named with the bare run id) each turn the suite
      red
- [x] 10.4b fmt, lint, repo-wide check, the HeyGen tests (73 passed,
      5 live ignored), double compile byte-identical, `version:check`
      (no contract-surface change)
- [x] 10.5a HeyGen's real 404 for an unknown voice id, recorded
      2026-12-02: `code`, `doc_url`, `message` ("Voice not found", no
      period) and `request_id`. It differs from the gate's own 404 for a
      clone. Owner decision (2026-12-02): keep both as they are and
      record why (design D3); the two tests that stand in HeyGen's 404
      now use its real shape
- [x] 10.5b With the key (2026-12-02): `deno task test:live
      connectors/heygen` after this section's change, 78 passed (the five
      live tests ran against HeyGen, none ignored; voices/get on a public
      voice took 1 s, one read)
- [x] 10.6 The live recordings are raw material and hold the company
      workspace's id and real media URLs. They live outside the
      connector, in the git-excluded `.heygen-live/recordings/`, until
      9.1 hand-minimizes them into shared chains
- [x] 10.7 (2026-12-02, review before the PR) The gate refuses a 2xx
      read whose `name` is missing, `null`, empty or not a string: the
      clone's 404 and a warning, where it used to pass as public (design
      D3). HeyGen's API reference lists `name` as required and
      non-nullable and all 2,654 public voices carried one, so no call
      under today's contract reaches the branch. One test over the three
      gated ids and the four shapes; red check: with the old verdict
      restored only that test turns red. fmt, lint, check, the HeyGen
      tests (74 passed, 5 live ignored), double compile byte-identical,
      `version:check`. Also corrected: the provider header's billing
      paragraph (usage-based account, the 2026-12-02 rates) and 6.1 / 6.2

## 11. Rates from 2026-12-02 (Linear MON-773)

- [x] 11.1 Text-to-video and image-to-video at 0.02 / 0.035 / 0.075 /
      0.075 per second, at any length: the four long-clip lines and the
      selection over 15 seconds removed. Reference-to-video at 0.025 /
      0.05 / 0.08 / 0.095. HeyGen Voice at 0.000015 per character (per
      second of speech since 14.2). The
      reference image, speech-to-speech and Decision rates are not in
      HeyGen's notice and are unchanged (design D6, D10)
- [x] 11.2 Reference-to-video adds the read seconds unrounded and the
      fold rounds the line once (design D6). The rate table in
      `provider.test.ts`, every billing assertion, the spec scenarios
      and every copy that states a rate follow. Red checks: 7 single-line
      mutations (the 768p and 2k clip rates, the long-clip selection
      restored, the reference-to-video 480p and 2k rates, the read
      seconds rounded up again, the Voice rate) each turn the suite red.
      fmt, lint, check, the HeyGen tests (73 passed, 5 live ignored),
      double compile, `version:check`
- [ ] 11.3 After 2026-12-02 08:01 UTC, with the key: the video cards at
      the new rates, read on HeyGen's Billing page (the invoice, design
      D10) rather than in `GET /v3/requests`: a 480p 5-second clip, a
      16-second clip, a reference run with one video and three images
      (this also settles the reference image rate). Text-to-speech,
      speech-to-speech and the character unit are settled (14.1, 14.2)
- [ ] 11.4 Reference-to-video 16 to 30 seconds. No rate blocks it any
      more; it needs the reserve (30 plus the 15-second reference
      budget) and a timing check. Its own change
- [x] 11.5 Owner: whether text-to-speech carries a per-call line for
      HeyGen's 1/60 rounding. Not needed: HeyGen's invoice does not
      round per call (design D10, 14.1)
- [x] 11.6a Owner decision (2026-12-02): reference-to-video keeps billing
      whole seconds in this change, over-collecting less than one
      second's rate on a run with a reference video (design D6)
- [ ] 11.6b Open for discussion: a `MILLISECOND` unit in the engine (an
      engine minor bump) so that a vendor billing fractional seconds can
      be billed exactly. Not this change's

## 12. Review of PR #309 (2026-12-02)

- [x] 12.1 A keyed request left unanswered (design D8). The video submit
      lost in transit or answered 409 `request_in_progress` leaves the
      run `RUNNING` with `stage: "submit"`, and the poll sends the same
      submit again under the same key. Speech-to-speech does the same on
      a request lost in transit, a 504 or that 409, and gains a poll
      that only repeats the request; its run window is 600 s with a
      30-second cadence. `voices/clone` threw on that 409 (replaced by
      13.3)
- [x] 12.2 The video read waits out `Retry-After` (1-120 seconds) on a
      408, 429 or 5xx; a 429 that states none waits 30 seconds
- [x] 12.3 Speech-to-speech warns when a 2xx carries no readable
      duration, as the video and Decision settles do
- [x] 12.4 Text-to-speech counts Unicode code points, the unit the
      schema's limit counts (design D6). Since 14.2 that count only sizes
      the estimate: the bill is seconds of speech
- [x] 12.5 A media URL names a host and holds no whitespace (an
      authority with no host still passed; 13.4)
- [x] 12.6 Decision's copy says which answers carry `confidence`; its
      live test asserts HeyGen's own positive `usage.input_tokens` and
      that the evidence equals it
- [x] 12.7 Tests: the wire suite's fetch can lose a request, answer with
      headers, and moves the engine's clock when it sleeps. New cases
      for each of 12.1 to 12.5. The video and speech-to-speech
      acceptance cases now carry a fixture, since a request that cannot
      be sent is left unanswered and sent again
- [ ] 12.8 Not done here. A speech-to-speech live test needs a hosted
      public recording (7.6). The per-request rounding of a short
      text-to-speech call stays with 11.5
- [ ] 12.9 With a key: what a repeat under the same key answers after a
      speech-to-speech 504 (the finished result, the 409, or the 504
      again), and whether a recording HeyGen cannot fetch answers 504 or
      400. If a repeat can answer 504 for good, bound the repeats by
      that (design D8, limits)

## 13. Second review of PR #309 (2026-12-02)

- [x] 13.1 Speech-to-speech's first 503 keeps the run open, as a 504
      does: HeyGen asks for the same request after `Retry-After`
- [x] 13.2 A repeat is never sent before its wait ends (design D8). The
      start records each wait in `state.data.waitedMs`; the poll sums
      the engine's `timing.startRequestMs` and `timing.pollMsTotal` with
      it, and within a second of the budget sends nothing, so the run
      times out instead. `Retry-After` is no longer cut to 120 seconds
      for a repeat, only to the budget. The repeats are capped at what
      the fallback wait fits in the budget: 59 for the video submit, 19
      for speech-to-speech (20 requests, previously 21), 11 for the clone.
      Connector-only: the engine still cuts a wait and polls; changing
      that is not this change's
- [x] 13.3 `voices/clone` recovers within one run: a request lost in
      transit or answered 409 `request_in_progress` keeps the run open,
      and a new poll repeats the same request, body and key every 10
      seconds or `Retry-After`. The recovered 202 provisions one voice.
      The doc gains `pollMs: 10_000` beside the provider's 60 s / 120 s
- [x] 13.4 A media URL's authority needs a host: `https://:8080/x`,
      `https://@/x` and `https://user@/x` are refused; userinfo, a port of
      digits and a bracketed IPv6 host still pass
- [x] 13.5 12.4 no longer says the receipt confirmed HeyGen's unit
- [x] 13.6 Tests: a first 503 waits; a wait the budget cuts short sends
      nothing (speech-to-speech and video submit); `Retry-After: 1`
      cannot raise the count (speech-to-speech, video submit, clone);
      one `run()` recovers a lost and in-progress clone into one
      provisioned voice; the URL near twins
- [ ] 13.7 Whether a host treats `voices/clone`, now with a poll, as
      asynchronous joins 9.8

## 14. Third review of PR #309 (2026-12-03)

- [x] 14.1 HeyGen's invoice does not round per call. Its Billing page
      bills each product line as quantity times unit price, in seconds
      or minutes of output. The 1/60 steps appear only in the request
      log (`GET /v3/requests`), so no per-call line (design D10, closes
      11.5)
- [x] 14.2 Text-to-speech bills whole seconds of speech, by model:
      `voice_1_second` 0.00025 and `voice_1_turbo_second` 0.004/60
      ($0.015 and $0.004 a minute). The evidence is `data.duration`
      rounded up, 0 with a warning when unreadable. The estimate reads
      the text at 3 characters a second. The Billing page counts HeyGen
      Voice in minutes, and the test key's 3.95 minutes are its two
      calls of 17.08 and 218.44 seconds each rounded up (design D6, D10)
- [x] 14.3 Tests: seconds on each model's line, a 200 without a
      readable duration bills zero, the estimate at 3 characters a
      second (code points, not bytes or UTF-16 units), the rate table
