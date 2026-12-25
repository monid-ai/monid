## ADDED Requirements

### Requirement: Authorized public handle lookup
The Apify connector SHALL expose `apify#ntriqpro/sherlock-username-osint`
for public handle checks on chosen Sherlock sites through the standard
Apify start, poll and dataset lifecycle.

#### Scenario: Estimate a public lookup
- **WHEN** a caller supplies valid handles and selected sites, or none
- **THEN** the estimate allows one completed scan per handle and one match per handle and site, using the 25-site default bundle when no site is chosen.

#### Scenario: Settle hits, misses and notices
- **WHEN** a dataset contains multiple matches for one handle, a completed miss for a second, and a notice for a third
- **THEN** billing evidence counts each match and two completed scans, and the notice remains visible.

#### Scenario: Limit the lookup to public profiles
- **WHEN** a caller supplies an empty site list, more than 50 sites, a site outside the non-adult Sherlock list, an invalid handle, or an unsupported option
- **THEN** the connector rejects the input before starting the Actor.
