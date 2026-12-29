# cloro-connector (delta)

## ADDED Requirements

### Requirement: Google infinite scroll
`cloro#monitor/google` SHALL accept an optional boolean `infiniteScroll`
and send it to cloro unchanged. Its description SHALL say that it works
only on a phone device, that it is the only way to get results past page 3,
and that every result then has `page` 1 and `position` counts on from 1.

#### Scenario: Ten pages on a phone
- **WHEN** `cloro#monitor/google` runs with `device: "ios"`, `pages: 10` and
  `infiniteScroll: true`, and the search returns results
- **THEN** evidence is `{call: 1, extra_page: 9}` and the card is 21

#### Scenario: Url depth on a phone
- **WHEN** `cloro#monitor/google` runs with a `url` whose `num` is 250,
  `device: "mobile"` and `infiniteScroll: true`, and the search returns results
- **THEN** `extra_page` caps at 9 and the card is 21
