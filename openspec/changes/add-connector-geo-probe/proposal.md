# Proposal: Add the GEO Probe connector

GEO Probe provides regional AI search for South Korea, Japan and the United States. The connector exposes one operation that accepts a prompt and region and returns the answer and available source links.

The marketplace endpoint authenticates with `x-api-key`. Monid acknowledges each run and sends its one upstream request on the first poll. The connector measures completed requests as a count. Monid's commercial rate card remains part of onboarding.

This change adds a connector and replay fixtures without changing the connector engine. The replay covers a recorded Japan search on the marketplace endpoint.
