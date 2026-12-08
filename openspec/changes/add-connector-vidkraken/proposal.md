# Proposal: add-connector-vidkraken

## Why

Vid Kraken (vidkraken.com) is a YouTube download API: submit a video URL,
poll the job, get a direct CDN link to the file. Agents need the media
itself (to transcribe, clip, analyze or archive it), and no connector in
the catalog delivers it. Submitted by the vendor.

Everything it needs already exists: the lifecycle family carries the
submit-and-poll, and a leaf PER_UNIT model in a dollar pool carries the
per-MB rate. No engine, schema or compiler change.

## What Changes

- **connectors/vidkraken**: one endpoint, `vidkraken#download`
  (`POST https://vidkraken.com/api/v2/download`), Bearer auth, provider
  `lifecycle.start` / `lifecycle.poll` (`GET /api/v2/download/{jobId}`), no
  stop (the API has no cancel). Video (1080/720/480/360 MP4), audio
  (original stream, AAC, MP3) and clips (`startTime` / `endTime`) are one
  `format` parameter on one endpoint, as they are on the vendor's API.
- **The input is the vendor's wire body** (`url`, `format`, `startTime`,
  `endTime`, `language`); `format` defaults to `audio` at the binding, as
  the vendor documents. `webhookUrl` is not exposed: the run polls.
- **Idempotent submit**: `start` sends `Idempotency-Key: monid-<runId>`;
  the vendor replays the original job for a repeated key (24 h), so a
  retried start tick cannot queue a second download. A 409 (the first
  attempt still being accepted) throws retriable.
- **Billing**: pool `default` in US dollars, leaf PER_UNIT at $0.002 per
  MB delivered ($2/GB), 20 MB minimum per download.
  - Estimate (the hold): the vendor's 30-day average size per format —
    audio 30 MB, 360p 50, 480p 90, 720p 100, 1080p 310; audio-aac 30 and
    audio-mp3 60 (320 kbps vs the ~150 kbps original stream). The submit
    response's own `estimatedBandwidthMb` cannot price the hold: an
    estimate is input-only by contract.
  - Evidence (the settle): `billedBandwidthMb` on the COMPLETED job —
    whole MB, the 20 MB minimum already applied. `null` (size unknown)
    settles at zero with a warning.
  - No `usage.consolidate`: the meter is a quantity, so the derived fold
    is the bill.
  - The count rides the `CREDIT` unit with the label "MB delivered": the
    closed `Unit` vocabulary has no MEGABYTE, and adding one is an engine
    minor bump this change does not make.
- **Failures are free**: a non-2xx submit is data (zero usage); a FAILED
  job settles a synthesized 422 (502 for `NETWORK_ERROR` or no code); a
  COMPLETED job with no `downloadUrl` a synthesized 502. A non-2xx on the
  status GET throws retriable (the job is likely still running).
- **Synthetic fixtures** (`synthetic-` prefix): no key is held in this
  repo. Shapes follow https://vidkraken.com/openapi.yaml as read on
  2026-12-08.
- One line in `connectors/ids.lock.json`.

## Not exposed

`POST /info` (metadata), `POST /list-channel` and `POST /client-download`
(account add-ons), and `webhookUrl`.
