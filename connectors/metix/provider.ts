import { defineProvider, presets } from "@shared/core";

/**
 * Metix AI (platform.metix.ai) — people, job, company and academic data,
 * and contact lookup. Fifteen synchronous endpoints against
 * `https://mira-api.metix.ai`, auth `Authorization: Bearer <key>`: every
 * billable route Metix publishes.
 *
 * SEARCH AND READ ARE TWO CALLS, BY DESIGN. Every search answers with
 * encrypted string IDs and no record data at all; a second call turns up
 * to 100 of those IDs into records. No endpoint does both. The vendor
 * names this the most common integration mistake against the API, because
 * code written as though one call does both reads an empty payload and
 * concludes the dataset is empty. Each search endpoint's description
 * therefore names the detail endpoint that completes it.
 *
 * ONE credit pool. The account meters a single balance, API Credits, so
 * the pool is `default` (design D26/D6). Metix publishes the rate card
 * machine-readably: every endpoint in `GET /contract` carries a `quota`
 * block with `dynamicCost.formula` (the settle), `preflightMaxCost.formula`
 * (the estimate), `resultPath` (what to count) and `priceVersion`. The
 * models below are a transcription of that block at
 * `usage-pricing-v2026-11-30`, not an interpretation of prose.
 *
 * NO provider-wide `usage.consolidate` (design D27 — it is optional, and
 * pdl, clay and tinyfish ship without one). On the searches and the reads
 * Metix reports no meter the fns can read:
 * the success envelope is `{code, msg, data}` with the IDs, a `total` and
 * a `next` cursor and no billing field, and the response headers carry
 * request ids and the rate limit but no charge.
 * There is no claim to lift, so the derived fold settles those runs. The
 * two contact endpoints DO report `summary.charged_credits`, and each lifts
 * it in its own `consolidate`.
 *
 * ERRORS are real HTTP statuses, and `output.fromError` splits them by whose
 * problem they are. One operator key serves every caller, so an error about
 * the ACCOUNT (401, 402, 403, and anything unrecognized) must not reach the
 * caller as Metix wrote it: the 402 message carries the account's balance and
 * a link to top it up. An error about the REQUEST keeps its code, message and
 * docs link, which is what an agent repairs the call with.
 *
 * NO provider-wide `output.fromResponse`: the `{code, msg, data}` envelope
 * of a success rides through untouched, as it does through Metix's own MCP
 * server. Only the contact endpoints rewrite theirs, to drop billing marks.
 *
 * `usage.evidence` below is the provider-wide default for the structured
 * searches and the reads: count the one result the response carries, which
 * is the vendor's own `quota.resultPath` — `found` on the detail
 * endpoints, `<entity>_ids` on the searches. `metix#v1/people-search` and
 * the contact endpoints count something else, so they override it.
 */
export default defineProvider({
    name: "metix",
    meta: {
        displayName: "Metix AI",
        summary:
            "Search and read people, jobs, companies and academic research, " +
            "and find contact details.",
        description:
            "People, job, company and academic data built for agents: 900M " +
            "profiles, 90M job postings and 30M companies, plus " +
            "researchers, the papers they wrote and their institutions, all " +
            "searched through one grammar. A structured boolean query, or a " +
            "natural-language description of the person you want, returns " +
            "matching IDs; a second call turns up to 100 IDs into full " +
            "records. Search and read are deliberately separate calls, so a " +
            "filter can be narrowed against `total` before paying to read " +
            "any records. For people you have identified, a third call " +
            "finds a work email, a personal email or a phone number.",
        homepageUrl: "https://platform.metix.ai",
        docsUrl: "https://platform.metix.ai/docs/api",
        categories: [
            "people-enrichment",
            "company-enrichment",
            "jobs",
            "academic-search",
        ],
        notes: [
            "Every search returns encrypted string IDs and no record data. " +
            "Reading records is a second call to the matching detail " +
            "endpoint, capped at 100 IDs per request.",
            "An ID this API did not issue is refused with HTTP 400 " +
            "`invalid_id` naming the offending index, NOT " +
            "reported as not found, and it costs nothing. Sending one " +
            "dataset's ID to another dataset's read is the same refusal, " +
            "so IDs are not interchangeable between people, jobs and " +
            "companies.",
            "`provider_unavailable` means the service cannot take the call " +
            "right now, not that the request is wrong: retry later. " +
            "`rate_limited` carries `retry_after_seconds` when it is known. " +
            "Neither is charged.",
        ],
    },
    auth: {
        inject: presets.auth.bearer(),
        // credentials omitted → default { apiKey: non-empty string }, read
        // locally from METIX_CREDENTIALS_API_KEY (or the METIX_API_KEY
        // alias).
    },
    request: { baseUrl: "https://mira-api.metix.ai" },
    // Sync provider, no poll loop. Measured against production on
    // 2026-12-30, serial, n=5 per line (p50 / max, seconds); searches at
    // size 100, reads at 100 IDs:
    //
    //                    search           read
    //   people           3.36 / 5.92      3.90 / 4.94
    //   jobs             1.70 / 1.97      2.69 / 3.11
    //   companies        1.84 / 1.86      2.12 / 2.25
    //   researchers      1.84 / 2.09      2.36 / 3.50
    //   papers           2.11 / 2.46      2.05 / 2.08
    //   institutions     1.76 / 1.85      1.77 / 1.85
    //   people-search    3.97 / 4.53
    //   people/query at size 10000        7.56 / 8.93  (n=3)
    //
    // The slowest call of an earlier drill (2026-10-10) was 11.64 s. The
    // one route built to wait is contact/unlock, where the caller's
    // `wait_ms` is capped at 30 s by the vendor. 60 s covers all of it.
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    output: {
        /** `{code, message}`, plus what the caller can act on: the docs page
         *  and, for a body that failed validation, every fault in it.
         *  An ALLOWLIST keyed on Metix's stable `error_code`, so a code this
         *  connector has not met fails closed to the neutral answer. The
         *  HTTP status stays Metix's own: this hook cannot change it. */
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error_code");
            if (code === "rate_limited") {
                // `data.limit_subject` names which of the ACCOUNT's limits
                // was reached, so only the delay is passed on.
                const wait = utils.json.optionalGet(
                    data.output,
                    "$.data.retry_after_seconds",
                );
                return {
                    code: "rate_limited",
                    message: "Too many requests right now. Retry later.",
                    ...(typeof wait === "number"
                        ? { retry_after_seconds: wait }
                        : {}),
                };
            }
            const aboutTheRequest = [
                "query_spec",
                "unsupported_query_field",
                "unavailable_field",
                "unsupported_source_field",
                "renamed_source_field",
                "invalid_request",
                "validation_error",
                "invalid_id",
                "invalid_cursor",
                "request_too_large",
                "dsl_generation_invalid",
                "paper_condition_too_broad",
            ];
            if (typeof code !== "string" || !aboutTheRequest.includes(code)) {
                return {
                    code: "provider_unavailable",
                    message: "Service temporarily unavailable. Retry later.",
                };
            }
            const message = utils.json.optionalGet(data.output, "$.msg");
            // A 422 with several faults says "(2 more in data.errors)".
            const errors = utils.json.optionalGet(
                data.output,
                "$.data.errors",
            );
            const docsUrl = utils.json.optionalGet(data.output, "$.docs_url");
            return {
                code,
                message: typeof message === "string"
                    ? message
                    : "The request was refused.",
                ...(typeof docsUrl === "string" ? { docs_url: docsUrl } : {}),
                ...(Array.isArray(errors) ? { data: { errors } } : {}),
            };
        },
    },
    usage: {
        /** The one pool the account meters (design D26). */
        credits: { default: { label: "Metix API Credits" } },
        /** The generic QUANTITIES default (design D27): count the single
         *  result array in the envelope, which is the vendor's own
         *  `quota.resultPath`. A 200 carrying none of them, or an empty
         *  one, counts 0 — which is exactly the published rule, since a
         *  structured search that matches nothing and a detail read that
         *  finds nothing are both free. Flat and composite docs do not
         *  reach this fn: the compiler synthesizes the empty counts for
         *  meterless models, and people-search declares its own. */
        evidence: ({ data, utils }) => {
            if (data.usage.model.kind !== "PER_UNIT") return { counts: {} };
            // The detail endpoints report `found` as an INTEGER count, not
            // an array of records — reading it with optionalLen throws on
            // the type. The searches report an array of IDs. Each is the
            // vendor's own `quota.resultPath` for that family.
            const found = utils.json.optionalNum(data.output, "$.data.found");
            if (found !== undefined) {
                return { counts: { [data.usage.model.unit]: found } };
            }
            let counted = 0;
            for (
                const path of [
                    "$.data.profile_ids",
                    "$.data.job_ids",
                    "$.data.company_ids",
                    "$.data.researcher_ids",
                    "$.data.paper_ids",
                    "$.data.institution_ids",
                ]
            ) {
                const length = utils.json.optionalLen(data.output, path);
                if (length !== undefined) {
                    counted = length;
                    break;
                }
            }
            return { counts: { [data.usage.model.unit]: counted } };
        },
    },
});
