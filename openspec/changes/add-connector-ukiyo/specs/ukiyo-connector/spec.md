# Requirements
- No Ukiyo signup/key/funding or customer-managed crypto wallet.
- Trusted Monid context authorizes binding dynamic quote before any signature; caps, payer, network, asset and destination enforced.
- Durable saved recovery/signature state before submission; 202 and lost responses cannot cause a second authorization.
- Native owned-resource gates and transport scope checks; no credentials in engine output/state.
- Adopt native debit receipt exactly once; never double-bill from engine usage. Polling is free.
- Termination acknowledgment is not destruction or final settlement. Refund credit requires confirmed final accounting and trusted receipt verification, bound to original customer/debit.
- No hosted-readiness claim from mock ledger tests; exact private adapter boundary and live no-spend evidence recorded.
