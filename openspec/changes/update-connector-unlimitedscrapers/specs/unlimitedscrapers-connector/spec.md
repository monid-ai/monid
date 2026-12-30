# unlimitedscrapers-connector (delta)

## REMOVED Requirements

### Requirement: Flat price per successful call
**Reason**: The vendor prices each endpoint separately.
**Migration**: "Price per completed call" replaces it.

## ADDED Requirements

### Requirement: Price per completed call
Every endpoint SHALL settle a flat `PER_CALL` model in US dollars at the
vendor's published rate for that endpoint, per 2xx call, and SHALL estimate
one call at the same rate.

#### Scenario: The rate of each endpoint
- **WHEN** a call returns 200
- **THEN** `default` settles 0.000135 on `profile`, `profile-videos`,
  `followers`, `following`, `video`, `comment-replies`, `song`,
  `song-videos`, `search-suggestions` and `search-hashtag`
- **AND** 0.00027 on `search-keyword`, 0.000395 on `comments`, 0.0005 on
  `search-users` and `hashtag`, and 0.000725 on `hashtags`

#### Scenario: Happy settle
- **WHEN** `unlimitedscrapers#tiktok/search-keyword` returns 200 with data
- **THEN** usage is `{credits: {default: 0.00027}, evidence: {CALL: 1}}`

#### Scenario: Errors are free
- **WHEN** the vendor answers 400, 401, 402, 403, 404 or 503
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}`

### Requirement: The vendor's billing fields stay with the operator
`consolidate` SHALL strip `credits_used`, `credits_remaining` and `cost_usd`
from the output and SHALL claim nothing: they describe the operator's
account with the vendor.

#### Scenario: The vendor meter never moves the price
- **WHEN** `unlimitedscrapers#tiktok/video` returns 200 with any
  `credits_used` or `cost_usd`, or without them
- **THEN** usage is `{credits: {default: 0.000135}, evidence: {CALL: 1}}` and
  the output carries none of the three fields

### Requirement: A lookup that finds nothing is a billed call
A 200 for a target that does not exist, was deleted, is private or hides its
list SHALL settle like any other call, and the output SHALL keep the
vendor's flag and `message`. No summary, description, note or parameter
SHALL call such a lookup free.

#### Scenario: A hashtag nobody uses
- **WHEN** `unlimitedscrapers#tiktok/hashtag` returns 200 with
  `hashtag_not_found: true` and `data: null`
- **THEN** usage is `{credits: {default: 0.0005}, evidence: {CALL: 1}}` and
  the output carries `hashtag_not_found: true` and the `message`

#### Scenario: A hidden following list
- **WHEN** `unlimitedscrapers#tiktok/following` returns 200 with
  `following_hidden: true` and `data: []`
- **THEN** usage is `{credits: {default: 0.000135}, evidence: {CALL: 1}}`

### Requirement: An ignored page size says so
`count` on `unlimitedscrapers#tiktok/search-keyword` SHALL stay an optional
integer from 1 to 50, as in the vendor's API, and its text SHALL say that it
does not change the page size.

#### Scenario: count is accepted
- **WHEN** a caller passes `count: 50`
- **THEN** the input passes; `count: 51` fails with INVALID_INPUT
