# telnyx-connector (delta)

## ADDED Requirements

### Requirement: Fax endpoint
The connector SHALL provide `POST /faxes` as `telnyx#faxes`, category `fax`,
with a strict body: `to` (a +1 number outside the Caribbean, the US
territories and the 700 and 900 area codes) and `media_url` (an http or
https URL) required; `quality` optional. It SHALL declare the credentials
`{apiKey, faxConnectionId, faxFrom}` and add `connection_id` and `from` to
the submit only. Usage SHALL be COMPOSITE: `pages` in `PAGE` at 0.007 and
`call` in `SECOND` every 60 at 0.005, both from pool `default`.

#### Scenario: A delivered fax settles at its recorded cost
- **WHEN** the fax is `delivered` and its `fax` and `sip-trunking` detail
  records carry a `cost` in USD
- **THEN** credits are the sum of those costs, and the evidence is
  `page_count` and `call_duration`

#### Scenario: Cost records that do not appear
- **WHEN** 20 reads after delivery find no usable cost
- **THEN** the run settles on `page_count` and `call_duration` at the list
  rates

#### Scenario: Delivered without a meter
- **WHEN** a delivered fax has no positive `page_count` or `call_duration`
- **THEN** the run fails instead of settling at zero

#### Scenario: A fax that is not delivered
- **WHEN** the fax is `failed`
- **THEN** the run settles as a 500 whose `message` names the
  `failure_reason`, with zero usage

#### Scenario: A submit that may have gone out is not repeated
- **WHEN** the submit gets no answer, or a 2xx without an id
- **THEN** the run settles as a 502 after one submit

#### Scenario: Stopping a run
- **WHEN** the run is stopped
- **THEN** the fax is canceled and watched for up to 10 reads: `failed`
  bills nothing, `delivered` bills at the list rates, and anything else is
  UNRESOLVED

#### Scenario: The sender is not the caller's to choose
- **WHEN** the body carries `from`, `connection_id`, `from_display_name` or
  `webhook_url`
- **THEN** the run fails INVALID_INPUT and no request is sent
