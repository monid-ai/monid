# Implementation

- [x] Register the Qufas provider, text generation category and twelve IDs.
- [x] Bind chat, image and video schemas and per-model rate cards.
- [x] Handle pending media and recheck the original task on a transient error.
- [x] Test compiled endpoints offline with synthetic transport responses.
- [x] Verify all twelve models with a funded test key and reconcile usage against posted charges. Recheck rates if the hosted account changes.
- [x] Document lifecycle, metering assumptions and credential handling.
- [x] Add redacted provider fixtures and check every model's request, result and USD settlement offline.
