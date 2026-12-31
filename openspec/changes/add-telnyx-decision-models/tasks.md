# Tasks: add-telnyx-decision-models

## 1. Vendor surface

- [x] 1.1 Read the request schema, the limits and the price rows, and
      measure latency, context limits and token counting live
- [x] 1.2 Record one question of each type on Flash, one on Pro, and a 422
      past the Flash context

## 2. Connector

- [x] 2.1 `endpoints/decision/`: strict body, `model` defaulted and always
      sent, two TOKEN lines, settle from the response's model and count
- [x] 2.2 `provider.ts` meta names the endpoint

## 3. Tests and lock

- [x] 3.1 Rate card, both recordings, the omitted model, a 200 without a
      meter, estimate arithmetic, 422 and 401 at zero usage, schema bounds
      with passing near-twins, live gated on TELNYX_API_KEY
- [x] 3.2 `ids.lock.json`: add `telnyx#ai/typesafe/v1/systemone`
- [x] 3.3 fmt, lint, check, test, ids:check, version:check
