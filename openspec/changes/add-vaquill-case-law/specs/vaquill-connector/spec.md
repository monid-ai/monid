# vaquill-connector (delta)

## ADDED Requirements

### Requirement: Case-law reads on the shared vendor meter

The vaquill provider SHALL expose US case law, courts, judges, dockets and
oral arguments with the same auth and credit pool as the statute endpoints.

#### Scenario: Empty page

- **WHEN** a case-law list or search returns no rows
- **THEN** the caller is charged nothing

#### Scenario: Unmatched citation

- **WHEN** `POST /us/cases/resolve` matches only some citations
- **THEN** only the matched ones are charged
