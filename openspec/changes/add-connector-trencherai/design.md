# Design: add-connector-trencherai

No schema, engine or compiler change. This file records the
connector-specific decisions only.

## D1: Live tests are gated on `TRENCHERAI_LIVE=1`, not `liveSkip`

TrencherAI is x402-native and has no credential, so `liveSkip("trencherai")`
has nothing to detect: it skips when the provider's credential variables are
absent, and with an empty credential list it always skips. The endpoint live
tests therefore use an explicit opt-in,
`ignore: Deno.env.get("TRENCHERAI_LIVE") !== "1"`, the posture of the open
alienprobe PR #85 (`ALIENPROBE_LIVE=1`). Without a payer, a live call only
ever receives the free 402 challenge, so the live tests assert status 402
and zero usage.

## D2: `chain` defaults to `base` at the binding on multichain endpoints

`pre-buy-check`, `anti-bundler` and `thesis` declare `chain` with
`default: "base"` in the OpenAPI, so the binding inserts `chain=base` when
the caller omits it (D25). This does not defeat Solana detection: the
seller resolves the chain with `detectChainFromAddress(address, hint)`,
which returns `solana` for any base58 mint (32 to 44 base58 characters)
whatever the hint, and uses the hint only to tell BSC from Base for `0x`
addresses (EVM addresses default to Base). Sending `chain=base` for a
Solana mint is therefore the same lookup as omitting `chain`.
