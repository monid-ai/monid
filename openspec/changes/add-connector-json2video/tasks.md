# Tasks: add-connector-json2video

## 1. Drill the vendor surface

- [x] 1.1 Pin base url, `x-api-key` auth and the request bodies from
      json2video.com/docs/v2 (`reels-create`, `reels-get`, `movies-create`,
      `movies-status`, `json-syntax/movie`)
- [x] 1.2 Read the job states: reels `running` / `waiting` / `done` /
      `error`; movies `pending` / `running` / `done` / `error`
- [x] 1.3 Read the rates: photo reel 100 credits flat, render 1 credit per
      second at any resolution (credit-consumption page, 2026-12-23)
- [x] 1.4 Settle what is account-scoped under a shared key (templates, saved
      destinations, webhooks, Brand profile, reel and movie lists) and leave
      it out

## 2. Provider and endpoints

- [x] 2.1 `provider.ts`: `x-api-key`, base url, credits pool,
      `output.fromError` with the account-refusal digest
- [x] 2.2 `endpoints/reels`: schema, idempotent submit, poll, PER_CALL model,
      consolidate from `reel.credits`
- [x] 2.3 `endpoints/render`: schema, submit without resend, poll, PER_UNIT
      SECOND model, duration estimate, evidence, consolidate from
      `consumed_credits`

## 3. Tests

- [x] 3.1 Replay tests over synthetic fixtures: done, failed, refused,
      resubmitted, AI charges, invalid movie, estimate, schema gate
- [x] 3.2 Live recordings (`deno task record`) of a done reel and a done
      render, scrubbed of signed URLs, the account id and the balance; the
      failure paths stay synthetic, since they cannot be produced on demand
- [x] 3.3 `deno task ids:check --update`, `check`, `test`
