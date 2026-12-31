# vaquill-connector (delta)

## ADDED Requirements

### Requirement: Case-law reads on the shared vendor meter

The vaquill provider SHALL expose US case law, courts, judges, dockets and
oral arguments with the same auth and credit pool as the statute endpoints,
and SHALL settle each at Vaquill's `creditsConsumed` receipt, except case
resolve.

#### Scenario: Empty page

- **WHEN** a case-law list or search returns no rows and Vaquill charged it
- **THEN** the receipt is the bill

#### Scenario: Nothing charged on a fixed-price read

- **WHEN** a fixed-price case-law read (a case, a list or search page, a
  docket, a judge) answers with `creditsConsumed: 0`, or with none
- **THEN** the caller is charged nothing: its single line counts 1 only
  when the receipt is above 0

#### Scenario: Refunded answer

- **WHEN** a case's statutes come back unfinished (`coverage.complete:
  false`) with `creditsConsumed: 0`
- **THEN** the caller is charged nothing

#### Scenario: Batch

- **WHEN** `#cases/batch` or `#opinions/batch` returns fewer rows than ids
  sent
- **THEN** the evidence counts the rows returned

### Requirement: Case resolve bills the citations that matched

`POST /us/cases/resolve` SHALL take `citations` or `text`, never both, and
SHALL bill Vaquill's `distinctCitations` less its distinct `not_found`
citations, 1 credit each, declining Vaquill's claim.

#### Scenario: Unmatched citation

- **WHEN** `POST /us/cases/resolve` matches only some citations
- **THEN** only the matched ones are charged

#### Scenario: Nothing charged

- **WHEN** Vaquill's receipt is 0 or absent
- **THEN** the caller is charged nothing

### Requirement: Every endpoint stays on the documented base url

Every compiled case-law url SHALL begin `https://api.vaquill.ai/api/v1/us/`.
