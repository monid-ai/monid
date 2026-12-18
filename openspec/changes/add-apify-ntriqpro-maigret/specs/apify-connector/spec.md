## ADDED Requirements

### Requirement: Authorized public handle search across ranked sites
The Apify connector SHALL expose `apify#ntriqpro/maigret-actor` for public
handle searches over the top N sites of the Maigret list through the standard
Apify start, poll and dataset lifecycle.

#### Scenario: Estimate a search
- **WHEN** a caller supplies valid handles and a `topSites` depth, or none
- **THEN** the estimate allows one run fee, one completed search per handle and one match per handle and searched site, with 100 sites when no depth is given.

#### Scenario: Settle matches, misses and unbilled rows
- **WHEN** a dataset holds matches for one handle, a completed miss for a second, a miss marked `searchFeeCharged: false`, an error row and the run-start notice
- **THEN** billing evidence counts each match and two completed searches, and the unbilled rows stay visible.

#### Scenario: Limit the search to the public binding
- **WHEN** a caller supplies an invalid handle, an empty handle list, a depth of 0 or above 500, or an unsupported option
- **THEN** the connector rejects the input before starting the Actor.
