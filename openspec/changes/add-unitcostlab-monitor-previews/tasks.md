# UnitCostLab snapshot analysis checks

- [x] Match six product identities, snapshot shapes and USD prices to the public catalog.
- [x] Register six new IDs and preserve all prior endpoint and resource IDs.
- [x] Confirm all eleven synthetic public examples pass offline estimation.
- [x] Replay a synthetic analysis for each product with a provider-level fixture.
- [x] Verify the authenticated wire request, fixed product, idempotency key and absence of the authorization flag.
- [x] Reject missing permission, unrelated product fields and invalid snapshots before transport.
- [x] Check provider receipts, pricing discrepancies, free errors and balance redaction.
- [x] Document the offline example, cost, credentials and data limits.
- [ ] Verify paid settlement only with separate authorization and a funded test account.
- [ ] Check public catalog inclusion after upstream review and release.
