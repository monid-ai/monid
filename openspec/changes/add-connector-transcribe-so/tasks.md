# Tasks: add-connector-transcribe-so

## 1. Decisions (owner, 2026-09-26)

- [x] 1.1 Scoped connector: ONE endpoint, no by-id reads (shared key)
- [x] 1.2 Pool = US dollars; the fold settles — no `charge_usd` claim (D6,
      review 2026-09-26)
- [x] 1.3 Input = monid shape (`url` + `formats`), `source` derived from
      the host; `max_charge_usd` REQUIRED; no `toRequest`
- [x] 1.4 Lifecycle on the provider; polling (no callbacks); no stop
- [x] 1.5 A dedicated pay-as-you-go Transcribe so account funds the key

## 2. Provider

- [x] 2.1 `provider.ts`: meta + 7 shared notes, bearer auth,
      `baseUrl https://transcribe.so/api/v1`, timeouts (35 s / 6 h / 2 s),
      the shared-key comment block, `lifecycle.start` (flat wire body,
      Idempotency-Key = run id, 409/429/5xx throw, other non-2xx data,
      `quoted` → 502) / `lifecycle.poll` (`/wait?timeout=25&include=chapters`,
      429 → RUNNING with Retry-After, in-flight → RUNNING with stage, failed /
      cancelled / quoted → fixed 502, completed → `Promise.all` artifact
      reads gated by `formats`, 409 reasons, empty text accepted, detected
      language, chapter stripping, no `charge_usd`), dollars pool, NO
      `usage.consolidate` (D6)

## 3. Endpoint (1)

- [x] 3.1 `endpoints/transcriptions/schema/inputs.ts`: `url`,
      `duration_seconds?`, `language?`, `max_charge_usd?`, `formats?` —
      optionality only, `.strict()`, `.describe()` before `.optional()`
- [x] 3.2 `endpoints/transcriptions/endpoint.ts`: `POST /transcriptions`
      (id `transcribe-so#transcriptions`), binding
      `.required({max_charge_usd})` + defaults `language "auto"`,
      `formats ["markdown"]`, leaf `PER_UNIT · MINUTE` at 0.016667,
      estimate = ceil(max_charge_usd / 0.016667), evidence =
      ceil(duration_seconds / 60)

## 4. Fixtures (provider-level shared chains)

- [x] 4.1 `happy.json` (RECORDED 2026-09-26, all formats: 202 → timed-out
      wait → completed wait with chapters → transcript md in the export's
      Table-of-Contents layout → srt → vtt; serves the happy path and the
      formats-gating slices),
      `synthetic-insufficient-funds` (402), `synthetic-failed` (failed row
      with internal error text), `synthetic-poll-rate-limited` (429 +
      Retry-After 7 on the read), `synthetic-create-conflict` (409 +
      Retry-After 1 on the create, then the replayed 202)

## 5. Tests

- [x] 5.1 `lifecycle.test.ts`: happy (usage deep-equals the fold
      `{default: 0.033334}` / `{MINUTE: 2}` with no mismatch, attempts 2,
      output keys, detected language, chapters stripped, no id in the
      output), 402 pass-through zero usage, failed → 502 with fixed strings,
      429 poll → RUNNING pollAfterMs 7000 then settle, 409 create → throw
      then the retry converges, provenance (start/poll on the provider, no
      consolidate, no stop, timeouts, model, category), live test gated on
      `TRANSCRIBE_SO_API_KEY` asserting shapes, not amounts
- [x] 5.2 `endpoint.test.ts`: estimate purity + values (6 / 60 / exact
      multiple / duration advisory), 13 INVALID_INPUT gates + 5 accepted
      shapes, formats gating (all three / srt only / markdown only)
- [x] 5.3 Verify: fmt · lint · check · test · ids:check
- [x] 5.4 Record the real happy chain against
      `https://transcribe.so/test-90s.m4a` (`source external_url`,
      `duration_seconds 90`, `max_charge_usd 0.1`) with a dedicated
      pay-as-you-go Transcribe so account,
      hand-minimize into `fixtures/`, replace `synthetic-happy.json`,
      re-run tests, confirm size < 32 KiB and `rg tsk_live` is empty

## 6. Follow-ups (not in this change)

- [ ] 6.1 transcribe.so: per-key rate-limit override for the monid key
- [ ] 6.2 Ask monid for the hosted output-size cap (a long recording's
      markdown runs to hundreds of KB)

## 7. Refresh on current main (2026-12-14)

- [x] 7.1 Rebase onto origin/main (D26-D29 rate card, evidence/consolidate
      split, fixture strategy v2): no conflict; check green
- [x] 7.2 Move start/poll from the provider to the transcriptions endpoint
      (D9) so the provider can carry a synchronous endpoint
- [x] 7.3 Artifact reads sequential (D11); fixes the order-dependent
      formats test on current main; requestMs 35 s -> 50 s
- [x] 7.4 `endpoints/quotes/` (`POST /quotes`, FREE, `toRequest` derives
      `source`, `fromResponse` drops the quote id and account facts) +
      shared `schema/media.ts`; ids.lock gains `transcribe-so#quotes`
- [x] 7.5 Fixtures `quote-ok.json` / `quote-unavailable.json` RECORDED
      2026-12-14 (prod, test key, free calls) and kept verbatim
- [x] 7.6 Facts refreshed: display name "Transcribe so", 52 languages and
      dialects, billed per started minute, pricing read 2026-12-14
- [x] 7.7 Verify: fmt · lint · check · test (+ the live tests once with a
      test key)

## 8. Review fixes (2026-12-14)

- [x] 8.1 No account identifiers in the tree (fixtures, tests, openspec)
- [x] 8.2 `max_charge_usd` described as a ceiling checked when the job
      starts, never as a hard cap; true-up and re-drive scope stated
- [x] 8.3 `duration_seconds` dropped from the input (the server probes);
      the settle clamped to the held minutes (D12) with a test
- [x] 8.4 Rounding documented (D13); create-time 402s carry a fixed
      message (D14); the quote allowlist always applies
- [x] 8.5 Synthetic fixtures use cent-rounded 0.03 and a null charge on the
      failed job; one recorded chapter carries a dashboard deep-link so
      the tests fail if a chapter url reaches the output
- [x] 8.6 Account-dependent limits stated in the notes (1 file at a time,
      90 minutes on a new pay-as-you-go account); unmeasured speed claims
      removed

## 9. Final review (2026-12-18)

- [x] 9.1 Rebased onto main d215758; `connectors/ids.lock.json` regenerated
      with `deno task ids:check --update` (diff: our two lines)
- [x] 9.2 D13 corrected: the vendor charges $0.0167 x minutes rounded to the
      cent; the fold differs by under one cent up to 90 minutes, about 0.2%
      beyond
- [x] 9.3 Relayed create 400/401 bodies drop `transcription_id`; /wait 4xx
      return the code with a fixed message; test asserts no id rides
- [x] 9.4 Internal vendor file and function names removed from the record
- [x] 9.5 Verify: ids:check · check · fmt --check (whole repo) · lint ·
      version:check · `bash scripts/test-ci.sh`
