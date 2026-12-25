# Tasks: add-connector-miromiro

## 1. Decisions (vendor, 2026-12-11)

- [x] 1.1 Scope: every public endpoint except `/account` (the operator's
      own balance)
- [x] 1.2 Pool = MiroMiro API credits; `usage.creditsSpent` is the
      evidence, so cache hits and finished-page follow-ups settle at 0
- [x] 1.3 Text formats (`extract` css / tailwind / dtcg, `design-md` md)
      settle at the list rate: the charge is only in response headers
- [x] 1.4 The `usage` envelope and the account-side error messages never
      reach the caller (they carry the operator's balance and a signed
      top-up link)

## 2. Provider

- [x] 2.1 `schema/common.ts`: `zPageUrl`, `zRender`, `zFresh`,
      `zScreenshot`, `fieldsOf`, `zFramework`, `zTheme`
- [x] 2.2 `provider.ts`: meta + 4 shared notes, Bearer auth, baseUrl,
      timeouts (70 s: the vendor's functions stop at 60 s), credit pool,
      strict `usage.evidence`, `usage.consolidate` (strip `usage`),
      `output.fromError` (account-side redaction)

## 3. Endpoints (12)

- [x] 3.1 `code` — 10 (+5), section / selector / framework / theme
- [x] 3.2 `site/pages` — 0; `site/page` — 30 flat
- [x] 3.3 `brand` — 10 (+5)
- [x] 3.4 `extract` — 10 (+5), own evidence for the file formats
- [x] 3.5 `design-md` — 20 (+5), own evidence for format=md
- [x] 3.6 `images`, `svg`, `videos`, `audio` — 1 (+5); `fonts` — 5 (+5);
      `lottie` — 3 (+5)

## 4. Fixtures (recorded)

- [x] 4.1 `deno task record` against the live API (2026-12-11): a happy
      chain per endpoint, `brand/provider-error` (400), `code/not-found`
      (404), `extract/css`, `design-md/md`
- [x] 4.2 Account figures in `usage` replaced by placeholders;
      `creditsSpent` as recorded

## 5. Tests

- [x] 5.1 `provider.test.ts`: literal rate table = the compiled ids; every
      happy chain settles its rate and drops `usage`; balance / warning /
      top-up link stripped; cache hit settles 0; render surcharge from the
      count; missing count fails; error digest; account-side redaction for
      five codes; rate-limit message kept; text-body 504; fn provenance
      (one auth, consolidate, fromError; shared evidence on ten docs)
- [x] 5.2 Per endpoint: estimate (list rate, +5 with render), schema gate
      both ways, live test gated on `MIROMIRO_API_KEY`
- [x] 5.3 `connectors/ids.lock.json`: the 12 ids
