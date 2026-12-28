# Proposal: remove-cloro-sync-surcharge

## Why

cloro removed the 2-credit sync surcharge on 2026-12-XX. A synchronous
`/v1/monitor/*` request now costs the base credits plus the add-ons. The
connector sends every run as one synchronous request, so each card was 2
credits too high.

## What Changes

- **Base lines**: each endpoint's base line drops by 2 credits. ChatGPT
  7 to 5, Gemini, AI Mode, Bing AI Mode and Meta AI 6 to 4, Google, Bing
  Search and Google News 5 to 3, Google product 3 to 1.
- **Add-ons do not change**: state targeting +2, extra page +2, AI Overview
  +2, ChatGPT shopping product +0.5.
- **Text**: the provider comment, the provider note, the credit pool
  description, the endpoint notes and the base-line descriptions no longer
  name a sync surcharge.
- **Tests**: the card, the estimate and the claim tests use the new values.
  The real recordings were made before the change, so a receipt for an
  answer is 2 credits above the card. The ChatGPT shopping recording is 3.5
  credits above (8.5 against 5): 2 for the old surcharge and 1.5 for the 3
  shopping products, which the card cannot count before the run. The receipt
  still settles the run, and the card rides as `mismatch`. An empty answer
  is free, so its receipt is not claimed and there is no `mismatch`.

## Impact

- Lower estimates and lower fallback charges for every cloro endpoint.
- No id changes. No engine, schema or compiler change.
