# Proposal: add-connector-json2video

## Why

The catalog has video-generation models (Kling, HeyGen, MiniMax, ByteDance)
that make one clip, but nothing that delivers a finished, edited video:
script, pictures, voice-over, music and subtitles, cut together and rendered.
JSON2Video covers that step, and it is the piece an agent needs after a
generation model (put the clips in a Render scene) or instead of one (a
Reel from an idea).

It fits the connector standard without a new engine capability: both
endpoints are start/poll, as in the HeyGen connector.

## What Changes

- **connectors/json2video** - 2 endpoints against `https://api.json2video.com`,
  `x-api-key` auth, category `video-generation`.
  - `json2video#v2/reels` (`POST /v2/reels`): a finished narrated photo reel
    (15-90 s) from an idea or a script. Polls `GET /v2/reels/{id}`.
  - `json2video#v2/movies` (`POST /v2/movies`): a video rendered from a movie
    JSON. Polls `GET /v2/movies?project={id}&format=simple`.
- **Billing in JSON2Video credits**, plan-dependent in dollars, so the pool is
  credits and the conversion stays on the broker card. Reels: PER_CALL, 100
  credits. Render: PER_UNIT SECOND, 1 credit. Both read the vendor's own meter
  (D27): the reel's `credits.charged - credits.refunded`, the movie's
  `consumed_credits` (which also lists AI generation inside a movie).
- **Saved keys.** The render submit sends every voice element, and every
  element that names a connection, with `connection: "none"`, and drops
  `save-to-media`: the operator's saved ElevenLabs or Azure keys and its media
  library stay out of reach, and every generation is metered in credits.
- **Idempotency.** A reel submit carries `client_request_id` derived from the
  run id (its first 47 characters and a hash of the whole id), so
  an unanswered submit is sent again on the next tick and JSON2Video returns
  the same reel. `POST /v2/movies` has no idempotency key, so an unanswered
  render submit is NOT resent: the run ends as a zero-billed 502.
- **One account behind the key.** Not mirrored: motion reels (one at a time
  per account), `webhook`, `brand`, `save_as_template`, `until`, `dry_run`,
  `template` and `exports` (account templates and saved destinations). The
  provider's `output.fromError` answers refusals of the operator's account
  (credits, suspension, key) with a neutral `provider_unavailable`, reads the
  account-wide reel caps as `capacity_busy`, and drops `balance`.
- Live recordings (`live-` prefix) for the success paths of both endpoints;
  synthetic fixtures (`synthetic-` prefix) for the failure paths, which cannot
  be produced on demand.

## Capabilities

- `json2video-connector`.
