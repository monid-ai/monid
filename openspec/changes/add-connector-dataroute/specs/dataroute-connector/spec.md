## ADDED Requirements

### Requirement: Localized suggestions
The connector SHALL request suggestions for one seed phrase using the selected country and language.

#### Scenario: Omitted locale
- **WHEN** the caller supplies only a seed phrase
- **THEN** the request uses US English and returns the suggestion list

#### Scenario: Explicit locale
- **WHEN** the caller supplies a country and language
- **THEN** both travel with the query even when the response has no matches

### Requirement: Receipt settlement
The connector SHALL estimate USD 0.0005 per successful lookup and withhold the account billing object from the output.

#### Scenario: Vendor reports the charge
- **WHEN** the response includes a charge in micro-USD
- **THEN** settlement uses that amount converted to USD

#### Scenario: Rate limiting
- **WHEN** the provider returns HTTP 429
- **THEN** the request incurs zero usage
