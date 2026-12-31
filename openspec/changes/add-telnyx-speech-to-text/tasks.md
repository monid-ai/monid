# Tasks: add-telnyx-speech-to-text

## 1. Vendor surface

- [x] 1.1 Read the request schema and the price row, and check live the
      JSON body, `duration`, the billed seconds, the size limit, the error
      answers and the time for long recordings
- [x] 1.2 Record one file on each model and a link that redirects

## 2. Connector

- [x] 2.1 `endpoints/speech-to-text/`: strict body, `verbose_json` pinned,
      SECOND line, 300 s timeouts
- [x] 2.2 `provider.ts` meta names the endpoint

## 3. Tests and lock

- [x] 3.1 Rate card, both recordings, rounding, a 200 without a length or
      text, the estimate, the pinned format on the wire, 400, 422, 502 and
      401 at zero usage, schema bounds with passing near-twins, live gated
      on TELNYX_API_KEY
- [x] 3.2 `ids.lock.json`: add `telnyx#ai/audio/transcriptions`
- [x] 3.3 fmt, lint, check, test, ids:check, version:check
