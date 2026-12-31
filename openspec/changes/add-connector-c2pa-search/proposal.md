# Proposal for the C2PA Search connector

Agents looking for public images with provenance metadata need to find records by signer, creator tool, or source domain. C2PA Search exposes these records through a public JSON API.

Add `c2pa-search#api/assets` using the native GET query parameters and keyset cursor. Expose source URLs and the recorded classification, validation, and trust fields. The call has no vendor credential or per-call charge. The connector uses the existing engine and does not open the source URLs or submit a validation job.
