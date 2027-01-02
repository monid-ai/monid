# Tasks: add-media-transports

## 1. Contract facts

- [x] 1.1 `config.yml`: `schema.media_since` (0.6.0), `schema.media_max_bytes`
      (20 MiB), `schema.media_inline_max_bytes` (64 KiB)
- [x] 1.2 `shared/core/config.ts`: parse + expose the three facts
      (`mediaSince`, `mediaMaxBytes`, `mediaInlineMaxBytes`)
- [x] 1.3 `engine/deno.json`: 0.5.0 → 0.6.0; `scripts/contract-paths.ts`:
      `shared/core/schema/common/media.ts` + `engine/media.ts`

## 2. @shared/core schema

- [x] 2.1 `schema/common/media.ts` — `zRequestBodyPlan` (encoding + media
      sources, with the D49 invariants), `zOutputMedia`, `MEDIA_KEY`,
      `MediaDescriptor`, `ArtifactStore`, `FetchedInput`, `MEDIA_ERROR` codes
- [x] 2.2 `sections/request.ts` (endpoint `request.body`) + `sections/output.ts`
      (`output.media`); `endpoint/doc.ts` request/output mirror
- [x] 2.3 `hooks/lifecycle.ts` — `LifecycleUtils.fetchInput` + `utils.artifacts`
      (D53/D55), `zLifecycleUtils` guard
- [x] 2.4 `schema/json/path.ts` — `setPath` (base64 inlining + D54 replace at
      path), beside `getPath`

## 3. @shared/compiler

- [x] 3.1 Emit `request.body` / `output.media` only when declared (pruneUndefined
      ⇒ no doc bytes move)
- [x] 3.2 Compile checks: D49 invariants, `PATH_PATTERN` on `output.media[].path`,
      the media field exists in `input.schema.body`
- [x] 3.3 `minEngineVersion` floors at `schema.media_since` iff the doc declares
      media (D56)

## 4. Engine — transport

- [x] 4.1 `engine/media.ts`: `assertRelayUrl` (D50), `readCapped`,
      `fetchMedia` (the ONE relay), `multipartBody`, `toBase64`/`fromBase64`,
      `mediaDescriptor`, `replaceAtPath`
- [x] 4.2 `interfaces/mod.ts`: `RequestBody` union on `PreparedRequest.body`,
      `TransportResponse.bytes`, `EngineCtx.artifacts`
- [x] 4.3 `engine/request.ts`: `buildRequestBody` (doc plan → `RequestBody`,
      pure) used by `buildRequest`
- [x] 4.4 `engine/transport.ts`: content-type-class sniff (D48), capped binary
      read (D51), materialize `json`/`multipart`/`binary` bodies incl. inline
      base64 (D49), auth fn sees a JSON body only
- [x] 4.5 `engine/fn-utils.ts`: `utils.fetchInput` + `utils.artifacts`; utility
      HTTP results present bytes as a descriptor; `utils.request` applies the
      doc's body plan

## 5. Engine — settle

- [x] 5.1 `engine.ts`: binary response → descriptor at settle; `output.media[]`
      lifted after consolidate, before `fromResponse` (D54)
- [x] 5.2 `ARTIFACTS_UNAVAILABLE` fail-closed above the inline cap (D53)

## 6. Tests (zero network)

- [x] 6.1 multipart encoding: field order, boundary, file part fetched from the
      caller's URL, `content-type` header
- [x] 6.2 binary read under and over the cap; textual bodies unchanged
- [x] 6.3 artifact offload: `$media.url` from the port, base64 dropped above the
      inline cap, `ARTIFACTS_UNAVAILABLE` without a port
- [x] 6.4 URL relay rejections: non-https, credentials in URL, loopback/private/
      metadata hosts, 3xx, over-cap (header AND streamed), plus the D48 valve
      (JSON mislabeled as a binary content type still reads as JSON)
- [x] 6.5 `output.media[]` extraction (gemini-shaped JSON) + `utils.fetchInput`
- [x] 6.6 End-to-end synthetic connector: multipart in → binary out → artifact
      URL, compiled from an in-memory def (five endpoints: elevenlabs
      multipart-text, topaz multipart-file, contextdev raw body, gemini base64
      in, bright-data-style base64 out) — no provider port, see the PR body

## 7. Gates + bundle identity

- [x] 7.1 `deno task check`, `test`, `lint`, `fmt`
- [x] 7.2 `deno task compiler:compile` twice — byte-identical (determinism):
      `6fea426ebb8dc2debc50061a1ab3dcfd08268978a0e0a449c09cad334a2a08d4`
- [x] 7.3 `deno task ids:check`, `deno task version:check`
- [x] 7.4 Bundle identity vs `main`: every doc/fn hash unchanged for connectors
      that declare no media — the two bundles differ ONLY in
      `toolchain.builtWithEngineVersion` (0.5.0 → 0.6.0, recorded provenance).
      NOTE: `ids:check` and `fmt --check` fail on clean `main` (1fe6de0) too
      (39 unlocked endpoint ids; 2 workflow files) — pre-existing, not this
      change.

## 8. Docs

- [x] 8.1 `DEVELOPMENT.md` pipeline (request encoding + response decode lines)
- [x] 8.2 `AGENT.md` invariants (the transport owns encoding; media descriptor)
- [x] 8.3 `openspec/changes/add-media-transports/specs/*` deltas
