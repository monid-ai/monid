# Implementation

- [x] Register the Qufas provider, text generation category and thirteen IDs.
- [x] Bind chat, image and video schemas and per-model rate cards.
- [x] Handle pending media and recheck the original task on a transient error.
- [x] Test compiled endpoints offline with synthetic transport responses.
- [x] Verify the original twelve models with a funded test key and reconcile usage against posted charges. Recheck rates if the hosted account changes.
- [x] Document lifecycle, metering assumptions and credential handling.
- [x] Add redacted provider fixtures and check every model's request, result and USD settlement offline.
- [x] Verify one live 1214 SSE request and its matching generation receipt.
- [x] Reproduce and test fourteen review cases, including failure and retry paths.
- [x] Verify 1214 hint placement, Flash tool history and default output limits.
- [x] Exercise throttled submissions, duplicate handling and bounded read delays offline.
