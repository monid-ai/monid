# Ukiyo — native Monid payment integration (host binding pending)

Target journey: discover Ukiyo → approve a Monid-funded purchase → receive a GPU
and scoped credentials → terminate → receive unused funds back in the same Monid
balance. **No Ukiyo signup, API key, separate funding or customer-managed crypto
wallet.** The previous account-funded implementation is superseded and retained
only in Git history.

## Working implementation

- Six native endpoints: live offers, pricing, purchase, owned status, credential
  delivery and termination. One owned `ukiyo/gpu` resource; Monid's existing
  reader gates foreign resource IDs before transport.
- `examples/ukiyo-native/transport.ts` implements the x402 v2 exchange outside
  connector hooks. It reuses Ukiyo's quote validator and pinned official
  `@x402/fetch` / `@x402/evm` packages, generates the existing P-256 recovery
  key, validates binding quote/body/network/recipient/asset/caps, asks the
  native host for authorization, signs once and durably saves the signature
  before submission.
- Use a stable requestId of 1–128 ASCII letters, digits, underscores or
  hyphens. The connector reserves the colon for ledger keys ending in
  `:refund`. An unsupported GPU does not consume a request ID.
- Expired unsigned quotes require a fresh quote and host authorization for
  its digest. The host must expire the old hold and bind the new digest
  without reusing prior consent or creating overlapping holds.
- After signing, retry only the original intent. Once the hold expires,
  recovery remains available but the adapter refuses another payment POST.
  If debit settlement is interrupted, retry the same purchase to obtain
  its original receipt before credential delivery or refund reconciliation.
- During a valid hold, 202 payments retry the original request/payment. Lost paid responses recover
  through Ukiyo's existing ECDH-ES JWE route without paying again. Wallet policy
  and authenticated customer scope are bound to stored purchase state.
- Purchase tokens, recovery private keys and SSH credentials stay in host
  custody, not engine output/state. The credential endpoint returns a
  host-provided private delivery handle.
- Status never bills again. Termination uses the existing async lifecycle (up to
  30 minutes), polling until reconciliation, and resource release remains
  pending until destruction and final accounting/refund are confirmed. A
  provisional refund does not credit the customer. Confirmed refunds invoke an
  idempotent credit against the original native debit receipt.

The purchase rate card reports the actual quoted USD debit (one CREDIT = one
cent); its pre-run estimate is the customer's cap. The resource has no second
recurring charge because Ukiyo's bounded prepaid block already covers runtime.
The host **must adopt the transport's debit receipt in normal run settlement**.
Applying a second generic debit from `usage` would double-charge; do not enable
this connector before receipt adoption is wired.

## Reproduce without spending

```sh
npx --yes deno task ukiyo
npx --yes deno task ukiyo:native:test
npx --yes deno task ukiyo:native:probe
```

Tests execute the full catalog's sealed units through the real Monid engine.
They use actual x402 typed-data signing and signature verification with an
ephemeral **unfunded** test wallet, actual JWE encryption/decryption, private
temporary saved state, and explicitly simulated Monid/provider/credential
services. Network permission is absent. The simulated $1 debit, 95-cent refund
and five-cent final charge are not real financial transactions or real GPU
delivery.

The live probe sends only an unsigned empty-body discovery POST to Ukiyo, public
GETs and a non-spending Monid inspect request. The 402 is indicative, **not a
binding purchasable quote**. No legal agreement is accepted, no payment
authorization is submitted, and no GPU is rented.

## Exact host integration seam

`NativeHost` is an adapter interface defined by this contribution, **not an
invented public Monid API**. It must bind to the existing private Monid
services:

1. Authenticated workspace/customer scope, approved spend policy, native budget
   authorization/hold and Monid-controlled payer signer. Holds expire with the
   quote; denial must occur before signing.
2. Durable, encrypted, scope-bound vault with cross-worker serialization, plus
   the existing resource reader/admission mechanism. Save recovery keys and
   original signed payment before submission. No ephemeral in-memory production
   custody.
3. Idempotent native debit/receipt adoption and refund credits against that
   debit; trusted refund verification; authenticated private credential delivery
   (for example an existing private resource-file facility, if supported).

A caller-supplied `scope`, fake approval, global shared token or a wallet funded
by the new customer is not an acceptable binding. The test host is not
production code. The transport performs no production setup and has no fallback
billing system.

Ukiyo fulfillment source emits `refundStatus`/`refundedMinor`, but the live
OpenAPI omits those properties and no funded response was inspected in this
task. The examined implementation also does **not** expose a refund transaction
hash. `verifyRefund` therefore deliberately remains a host policy seam: Monid
must specify whether its ledger accepts purchase-scoped authoritative completion
evidence or uses an existing settlement indexer. The implementation never
credits a mere pending promise. Do not present the synthetic verifier as chain
verification.

## Reproduced limitations

- Stock public `directTransport`: unsigned discovery returns HTTP 402; it does
  not authorize/sign/retry.
- Stock public `relayTransport`: `NOT_IMPLEMENTED`, message
  `relayTransport is implemented by the hosted Relay (monid-services)`.
- Real hosted `/v1/inspect`: HTTP 401, `UNAUTHENTICATED`, without a Monid
  credential. This is an authentication result, not evidence that the private
  relay lacks x402.
- Hosted public Ukiyo search currently returns no entries. Only Monid can
  register/release this provider and install its trusted binding.

The code is ready for host integration review, **not a launched native-payment
integration**. Production Monid debit/refund, native credential delivery, real
GPU provisioning and SSH remain untested. No public submission, email,
production backend change or spending has occurred.
