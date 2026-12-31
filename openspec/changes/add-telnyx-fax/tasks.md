# Tasks: add-telnyx-fax

## 1. Vendor surface

- [x] 1.1 Read the request schema, the price rows and the detail records
- [x] 1.2 Send one one-page fax and record it from submit to cost records

## 2. Connector

- [x] 2.1 `endpoints/faxes/`: strict body, own credentials, start, poll,
      stop, page and call lines, cost from the detail records
- [x] 2.2 `fax` category, `provider.ts` meta

## 3. Tests and lock

- [x] 3.1 Rate card, the recorded fax, the sender on the submit alone, a
      missing sender, dearer destination, late and missing cost records, a
      delivery without a page count or time, failure, rejected and lost
      submits, failed reads, stop, estimate, schema bounds with passing
      near-twins, live gated on the three credentials and FAX_LIVE_TO
- [x] 3.2 `ids.lock.json`: add `telnyx#faxes`
- [x] 3.3 fmt, lint, check, test, ids:check, version:check
