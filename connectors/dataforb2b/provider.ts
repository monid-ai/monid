import { defineProvider, presets } from "@shared/core";

/**
 * DataForB2B (dataforb2b.ai) — B2B people and company data: structured
 * search over professional profiles and companies, and per-profile
 * enrichment with work email, personal email and mobile number. Three
 * synchronous endpoints against `https://api.dataforb2b.ai`, auth header
 * `api_key`.
 *
 * TWO BALANCES (https://dataforb2b.ai/pricing and
 * https://docs.dataforb2b.ai/get-started/pricing, read 2026-12-16):
 *
 *   - RECORDS, the plan's monthly volume: 1 per person or company a search
 *     returns, 1 per profile enriched, 1 per work email found.
 *   - CONTACT CREDITS, a prepaid dollar balance on top of the plan: $0.03
 *     per personal email found, $0.15 per mobile number found.
 *
 * Misses and empty searches are free. Every successful response carries
 * `credits_used`, the RECORDS charged: the provider consolidate claims it
 * (design D27) and lifts it out of the payload. Contact credits are in no
 * receipt, so `enrich/profile` states its own consolidate. Accounts created
 * before 2026-10-24 keep an earlier card: their receipt bills, and the run
 * reports `usage.mismatch.derived`.
 */
export default defineProvider({
    name: "dataforb2b",
    meta: {
        displayName: "DataForB2B",
        summary: "Search and enrich B2B people and companies, with work " +
            "email, personal email and mobile number.",
        description: "DataForB2B is a B2B data API over professional " +
            "profiles and companies. Search people by current or past " +
            "employer, title, skills, education, languages, location, and " +
            "their employer's funding, open jobs and tech stack; search " +
            "companies by industry, size, headcount growth, headquarters " +
            "and office locations, funding and tools used. Then enrich any " +
            "profile into its full work history with a work email, a " +
            "personal email and a mobile number, contact data being " +
            "charged only when found. Reach for it to build a prospect or " +
            "candidate list from structured criteria and turn the matches " +
            "into contactable leads.",
        homepageUrl: "https://dataforb2b.ai",
        docsUrl: "https://docs.dataforb2b.ai",
        categories: ["people-enrichment", "company-enrichment"],
        notes: [
            "Errors use a `{detail}` envelope: a list of field errors for " +
            "422, an object `{error, available_credits, required_credits}` " +
            "for a 402 on records, a string for everything else.",
            "A 402 on records is decided BEFORE the call from the worst " +
            "case (requested count × rate), so a balance that would cover " +
            "the actual results can still be refused.",
        ],
    },
    auth: { inject: presets.auth.header("api_key") },
    request: { baseUrl: "https://api.dataforb2b.ai" },
    // large searches and contact lookups can take tens of seconds
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        credits: {
            records: {
                label: "records",
                description: "the plan's monthly volume; each response's " +
                    "`credits_used` is the charge",
            },
            contact_usd: {
                label: "contact credits (US dollars)",
                description: "prepaid balance, separate from the plan, for " +
                    "personal emails and mobile numbers",
            },
        },
        /** The records charged (design D27), lifted out of the payload. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.credits_used",
            );
            return {
                credits: {
                    ...(typeof value === "number" ? { records: value } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** `{detail}` → `{message, error_code?, raw}`. `detail` is a list of
         *  field errors (422), an object with `error` (402 on records), or
         *  a string (everything else). */
        fromError: ({ data, utils }) => {
            const detail = utils.json.optionalGet(data.output, "$.detail");
            const error = typeof detail === "object" && detail !== null &&
                    !Array.isArray(detail)
                ? utils.json.optionalGet(detail, "$.error")
                : undefined;
            const first = Array.isArray(detail) && detail.length > 0
                ? utils.json.optionalGet(detail[0], "$.msg")
                : undefined;
            const message = typeof detail === "string" && detail !== ""
                ? detail
                : typeof error === "string"
                ? error
                : typeof first === "string"
                ? first
                : "DataForB2B API error";
            return {
                message,
                ...(typeof error === "string" ? { error_code: error } : {}),
                raw: data.output,
            };
        },
    },
});
