# Design: add-media-transports

Decisions continue the D-numbering from `refine-resource-model` (D38–D47).
"v1" = monid-services, whose `fetchBinaryInput` (server-side URL fetch, 20 MB
cap) and `offload-run-media-outputs` (bytes → workspace file, a link in the run)
are the behaviour the hosted catalog already has.

## D48 — Media crosses the port as BYTES; text stays text

`TransportResponse` gains ONE optional field, `bytes: Uint8Array`, set only when
the response's content type is not textual. `body: string` keeps its meaning and
its read (`response.text()`) for every textual body — including the no-content-
type case, which is how every fixture and every legacy endpoint answers. A
transport that surfaces neither an honest content type nor bytes therefore keeps
today's behaviour exactly; corruption is fixed, not re-specified.

Sniffing is a content-type CLASS, not a parse attempt: JSON (`application/json`,
`+json`), `text/*`, XML, form-urlencoded, javascript, CSV and NDJSON are textual;
everything else (`image/*`, `audio/*`, `video/*`, `application/octet-stream`,
PDF, zip) is binary. The engine never sniffs bytes to guess, because the vendor
already told us and a guess is a silent corruption risk.

ONE valve on that class, because the change must not CREATE a regression for a
vendor that mislabels its JSON (octet-stream is a common mistake): when the
declared type is non-textual, the bytes are still presented as text if they
decode as STRICT UTF-8 and parse as JSON. That valve cannot fire on real media
— no audio, image or video file survives a strict UTF-8 decode — so it costs
one decode attempt and keeps every pre-media endpoint answering exactly as it
did.

## D49 — The request body is a DECLARED wire encoding, materialized by the transport

`request.body` on the def (absent ⇒ `json`, unchanged) declares:

- `encoding: "json" | "multipart" | "binary"`;
- `media: [{ field, path?, filename?, contentType?, maxBytes? }]` — body fields
  whose value is a caller-supplied public https URL. The transport fetches the
  bytes; where they land depends on the encoding: a multipart FILE part under
  the same field name, the whole body (binary), or base64 at `path` (json). The
  source field never reaches the vendor in the json case — it is a transport
  directive, not a vendor field.

Compile checks hold the invariants (json ⇒ `path` required; multipart/binary ⇒
`path` forbidden; binary ⇒ exactly one entry; the field must exist in
`input.schema.body`). `buildRequest` turns the plan into a `RequestBody` union
(`json` | `multipart` | `binary`) — pure, no IO; the TRANSPORT materializes it,
because fetching a URL is IO and all IO flows through the ONE transport port.
`utils.request()` (the default relay) applies the doc's plan to whatever body it
sends; `utils.http` (raw, zero-defaults) always sends JSON — a fn asking for the
raw capability is asking for exactly what it stated.

Multipart bytes: parts in declaration order of the body object (deterministic),
a random 16-byte hex boundary, scalars stringified, objects/arrays JSON-encoded
(a form field is flat; a vendor wanting another spelling joins in `toRequest`).

## D50 — ONE URL relay guard, beside the transport that fetches

`engine/media.ts` holds the single guard every media fetch passes:

- scheme must be `https:`;
- no `user:pass@` in the URL;
- host must not be `localhost`/`*.localhost`/`*.local`/`*.internal`, and an IP
  literal must not be loopback, private, link-local (incl. the cloud metadata
  address), CGNAT, multicast or unspecified;
- a 3xx answer is a REJECTION (`redirect: "manual"` — a redirect is how a
  public URL becomes an internal one);
- the byte count may not exceed `schema.media_max_bytes` (20 MiB, v1's relay
  cap), checked on `content-length` AND on the streamed read.

DNS rebinding is NOT defended in the engine: resolving a host to an IP here and
connecting later is a TOCTOU race the engine cannot close, and v1 closes it at
the Relay. The static guard is the honest OSS posture; the design says so
instead of pretending otherwise. Rejections are `MEDIA_URL_REJECTED` (policy) and
`MEDIA_TOO_LARGE` (cap), both non-retriable — retrying cannot change a URL's
host or a vendor's size.

## D51 — A binary response is READ under the cap; text is read as text

The transport checks `content-length` first, then reads the body through a
capped stream, so a hostile or lying server cannot OOM the process: the cap is
enforced on the bytes actually received, not on the header. Textual reads are
untouched (no cap — a text body was never capped and re-specifying it here would
be a silent contract change for every existing endpoint).

## D52 — The media descriptor is the ONE presentation of bytes

```json
{ "$media": { "contentType": "audio/mpeg", "byteLength": 12345,
              "base64": "…", "url": "https://…" } }
```

`base64` is present only when `byteLength ≤ schema.media_inline_max_bytes`
(64 KiB) — a run result is not a file host. `url` is present when the host binds
an artifact port (D53). The descriptor is plain JSON, so it crosses every
boundary that already exists: run output, `usage.evidence` (a per-byte price is
`utils.json.num(output, "$.$media.byteLength")`), `output.schema`, and the
lifecycle `state` cap. A doc's `output.fromResponse` sees it as `data.output` —
the bytes are never re-typed as a string and never lossily decoded.

## D53 — The artifact port is a HOST capability, exposed to effectful fns only

`EngineCtx.artifacts` = `{ put(bytes, contentType) → url }`. One port, two
consumers:

- the ENGINE, at settle, for every binary response and every `output.media`
  path (D54) — present ⇒ always offload, so a caller gets a durable link and run
  output stays small; absent ⇒ inline under the cap, `ARTIFACTS_UNAVAILABLE`
  above it (fail closed: silently truncating or inlining 8 MB is worse than
  saying the host is unwired);
- the EFFECTFUL lifecycle family, as `utils.artifacts.put(bytes, contentType)`,
  so a fn that synthesized bytes can hand them off too. The pure hooks never see
  it — capability follows effectfulness, exactly like `utils.http`. A host with
  no port gets a throwing stub (`ARTIFACTS_UNAVAILABLE`), the same structural
  withholding `utils.resources` uses.

`put` accepts `Uint8Array` or a base64 `string`, because a fn's `utils.fetchInput`
answer is base64 (D55) and re-encoding bytes in a fn would need `atob`, which is
not on the closed-term whitelist.

## D54 — `output.media[]` lifts embedded base64 out of a JSON response

A doc declares `output.media: [{ path, contentType? }]` for a JSON response
that carries media as a base64 string (gemini video's MP4). At settle, AFTER
`usage.consolidate` (the vendor's meter reads the wire, as always) and BEFORE
`output.fromResponse`, the engine base64-decodes the value at each path and
replaces it with a descriptor (D52) — offloaded when the host binds a port, else
inlined under the cap. A path that is absent or not a string is left alone (the
vendor's answer is data; only the declared shape is transformed). This is the
same "one motion" the engine already uses for `usage.consolidate`'s output.

## D55 — `utils.fetchInput(url, { maxBytes })` keeps "public URL in" for fns

The lifecycle family's relay, returning
`{ contentType, base64, byteLength }` — JSON-safe by construction, so it may
ride in a fn's own request body, and pass through `utils.artifacts.put`. Same
guard and cap as D50 (`maxBytes` narrows, never widens, `media_max_bytes`).
Base64 rather than bytes because a lifecycle fn runs closed-term inside the
engine: the descriptor and the inline body are both base64 already, and a
`Uint8Array` in the fn ctx would be a type the rest of the ABI cannot carry.

## D56 — Versioning: `media_since` floors ONLY docs that declare media

A new `schema.media_since` (0.6.0). The compiler adds it to `semverMax` when a
doc carries `request.body` or `output.media` — the `resources_since` precedent —
so no existing doc's `minEngineVersion` moves and the compiled bundle stays
byte-identical for every doc that declares no media (asserted in tasks §7).
`fn_abi_since` is NOT bumped (0.1.0 stays): the new utils are additive to the
EFFECTFUL family and a pure-hook doc gained nothing, which is exactly the
reasoning that kept the 0.2.0 response-header addition off `fn_abi_since`.
`async_since` is not bumped either — flooring every async doc (apify's whole
catalog) for a capability most never call is a bigger lie than the alternative:
`utils.fetchInput`/`utils.artifacts` are not compile-detectable in a fn BODY, so
a lifecycle fn that calls them on an older engine fails at run time with a
"not a function" TypeError — an uncaught throw inside a lifecycle fn, which the
wrapper maps to `EXECUTION_FAILED` (retriable) as the HOOK's error. That is not
what a caller sees from a start/poll call, and never what `stop()` returns:
`stop()` swallows a failing teardown by construction (its public result is
`STOPPED_UNSETTLED`, or `UNRESOLVED` for a cadenced/billable run that must be
reconciled out of band). Stated here so nobody reads the missing floor as an
oversight, or the error code as a stop outcome.

## D57 — Caps and codes are declared, not discovered

`config.yml` gains three contract constants — `schema.media_since`,
`schema.media_max_bytes` (20 MiB), `schema.media_inline_max_bytes` (64 KiB) —
loaded override-free like every other `schema.*` fact. Two error codes carry the
whole new failure surface: `MEDIA_URL_REJECTED` and `MEDIA_TOO_LARGE` (D50);
`ARTIFACTS_UNAVAILABLE` (D53) is the third, and it names a HOST wiring gap
rather than a caller mistake — hosts alarm it, callers cannot fix it.
