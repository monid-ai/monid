import { defineProvider, presets } from "@shared/core";

/**
 * Reverse Contact (reversecontact.com): B2B people and company data. JSON
 * over HTTPS against `https://api.reversecontact.com`, public API v2,
 * bearer auth (`rc_...` keys). Published contract:
 * `https://api.reversecontact.com/openapi.json`; docs:
 * `https://docs.reversecontact.com`.
 *
 * Seventeen endpoints. Fourteen are one synchronous exchange (fetch,
 * availability check, enrich, search, count, filter auto-completion). The
 * three contact endpoints (email, email verification, phone) are
 * asynchronous upstream: the submit answers a job acknowledgement and the
 * result is read from `GET /v2/webhooks/{webhookId}`, which each of them
 * polls in its own lifecycle (none on the provider, which would replace the
 * declarative path of the synchronous fourteen).
 *
 * THE RECEIPT SETTLES EVERY RUN. Every v2 success envelope reports what the
 * call drew, in Reverse Contact credits:
 *
 *   { success, data, error: null,
 *     quotas: { creditsConsumed, workspace: {...}, key: {...} },
 *     metadata: { requestId, executionTimeMs } }
 *
 * `quotas.creditsConsumed` is computed by the same function the gateway
 * bills with: 1 per delivered search result, 2 per enrichment, 1 per fetch,
 * the prompt searches' base credit, 0 on an empty page, 0 for the counts,
 * the availability checks and the auto-completion. The rate card is the
 * Classic one, the broker account's:
 * `https://docs.reversecontact.com/pricing/classic` (read 2026-12-22). So
 * every billed doc here is a leaf `PER_UNIT` in `CREDIT` units at amount 1, the provider's
 * `usage.evidence` reads the receipt as the count and `usage.consolidate`
 * claims the same figure. The receipt has to be the evidence and not only
 * the claim: the engine prunes a zero claim and falls back to the derived
 * fold, and an empty search page is a real zero.
 *
 * `quotas` is plucked out of every output, success and error alike: beside
 * the receipt it carries the ACCOUNT's balance, limits and ids, which are
 * the broker's business, not the caller's.
 *
 * MISSES ARE FREE, and arrive as non-2xx, which the engine zero-bills: a
 * profile the cached database does not hold, an enrichment without a match
 * and an unknown lookalike seed are 404 at 0 credits; every validation
 * refusal (422) and every 4xx other than 404 is 0 credits upstream. The
 * free availability checks answer a profile they do not hold with 200
 * `data.exists: false`.
 *
 * SURFACES NOT IN THIS CONNECTOR, and why:
 *   - The `/live` fetches: they bill a miss (2 credits on a 404), which
 *     cannot settle here, and they deliver through webhooks.
 *   - Lists (`/v2/lists/**`): durable workspace state. On a broker every
 *     caller shares one workspace, so one caller's list is every caller's.
 *   - `GET /v2/usage`: the broker account's balance, nothing a caller owns.
 *   - The filter catalogs (`GET .../available-fields` on both searches):
 *     the search inputs already state the filters.
 */
export default defineProvider({
    name: "reversecontact",
    meta: {
        displayName: "Reverse Contact",
        summary: "Find, enrich and reach B2B people and companies: 811M " +
            "professional profiles, reverse email lookup, work and " +
            "personal emails, phones, and free counts and checks.",
        description: "B2B people and company data for agents, over 811M " +
            "professional profiles and 34.6M active companies in 249 " +
            "countries (weekly snapshot, docs.reversecontact.com/data-" +
            "coverage). One provider for every step of a lead, account or" +
            " candidate task. Identify: turn an email (reverse email " +
            "lookup), or a name and a company, into a full professional " +
            "profile with its LinkedIn URL; read any person or company " +
            "from its LinkedIn URL; enrich a company from its website " +
            "domain. Search: find people by title, function, seniority, " +
            "current or past employer, school, skills, languages, " +
            "location, tenure and recent job changes, or companies by " +
            "industry, headcount, founding year and headquarters, with " +
            "structured filters or one plain-language prompt; find " +
            "lookalikes of a seed profile. Reach: find a work email, a " +
            "personal email or a phone number, and verify an email before" +
            " sending. Free first steps: count a search, check whether a " +
            "profile is held and how fresh it is, and autocomplete " +
            "filter values, so an agent sizes and validates a query " +
            "before it pays. Enrichments, fetches and email or phone " +
            "lookups that find nothing cost nothing, and searches bill " +
            "only the results delivered. Reach for it for lead " +
            "enrichment, prospect and account list building, inbound " +
            "qualification, CRM hygiene and recruiting.",
        homepageUrl: "https://reversecontact.com",
        docsUrl: "https://docs.reversecontact.com",
        categories: ["people-enrichment", "company-enrichment", "linkedin"],
        notes: [
            "Errors answer `{success: false, error: {code, message, " +
            "details?}}`. The `code` is the part to branch on: " +
            "`VALIDATION_ERROR` and the search-filter codes " +
            "(`UNKNOWN_FIELD`, `INVALID_FILTER_VALUE`, " +
            "`NO_FILTER_PROVIDED`...) name the field and suggest the fix.",
            "A 451 `DATA_SUBJECT_BLOCKED` means the person asked to be " +
            "removed (GDPR/CCPA): nothing is returned and nothing is " +
            "billed. Search pages drop such profiles silently and bill " +
            "only what they deliver.",
            "A 429 carries `details.retryAfter` (seconds) and a " +
            "`retry-after` header.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.reversecontact.com" },
    /** The gateway's own deadlines: 32s for fetches, 37s for searches, 52s
     *  for the prompt searches, 62s for a person enrichment. */
    timeouts: { requestMs: 65_000, runMs: 70_000 },
    usage: {
        /** ONE pool: Reverse Contact credits. Every surface (API, MCP,
         *  CLI, dashboard) draws from the same workspace balance. */
        credits: {
            default: {
                label: "Reverse Contact credits",
                description: "Reverse Contact credits, drawn from one " +
                    "workspace balance; each response reports its own " +
                    "draw in `quotas.creditsConsumed`",
            },
        },
        /** THE RECEIPT IS THE EVIDENCE: the count of a billed doc is the
         *  envelope's `quotas.creditsConsumed`, so a zero receipt settles
         *  zero. Every v2 success carries it: a 2xx without it fails closed
         *  (FN_CONTRACT) instead of settling delivered data at zero. Free
         *  docs count nothing. */
        evidence: ({ data, utils }) => {
            if (data.usage.model.kind !== "PER_UNIT") return { counts: {} };
            return {
                counts: {
                    [data.usage.model.unit]: utils.json.num(
                        data.output,
                        "$.quotas.creditsConsumed",
                    ),
                },
            };
        },
        /** The vendor's own claim, lifted out with the whole `quotas`
         *  block (the account's balance and limits). A zero receipt claims
         *  nothing, which keeps the free counts claim-free. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(data.output, "$.quotas");
            const consumed = value === undefined
                ? undefined
                : utils.json.optionalNum(value, "$.creditsConsumed");
            return {
                credits: {
                    ...(consumed !== undefined && consumed > 0
                        ? { default: consumed }
                        : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** `{success: false, data: null, error: {code, message, details?},
         *  quotas?, metadata?}` to `{message, code?, details?, raw}`, with
         *  `quotas` (the account's balance) removed from `raw`. Two other
         *  shapes land here: the phone finder's 410 when phone finding is
         *  off (`{error: "endpoint_unavailable", message, alternative}`),
         *  and a contact job the lifecycle settled as a miss or a failure
         *  (the poll envelope, whose `data.errorCode` says why). */
        fromError: ({ data, utils }) => {
            const raw = utils.json.pluck(data.output, "$.quotas").rest;
            const error = utils.json.optionalGet(raw, "$.error");
            const isObject = error !== null && typeof error === "object" &&
                !Array.isArray(error);
            const errorCode = isObject
                ? utils.json.optionalGet(raw, "$.error.code")
                : undefined;
            const errorMessage = isObject
                ? utils.json.optionalGet(raw, "$.error.message")
                : undefined;
            const details = isObject
                ? utils.json.optionalGet(raw, "$.error.details")
                : undefined;
            const jobCode = utils.json.optionalGet(raw, "$.data.errorCode");
            const code = typeof errorCode === "string"
                ? errorCode
                : typeof error === "string"
                ? error
                : typeof jobCode === "string"
                ? jobCode
                : undefined;
            const jobMessage = Object.entries({
                "email-not-found":
                    "No email address of the requested kind was found for this person. Nothing was billed.",
                "phone-not-found":
                    "No phone number was found for this person. Nothing was billed.",
                "person-not-found":
                    "The person could not be identified. Nothing was billed.",
                "data-not-found":
                    "No contact data was found for this person. Nothing was billed.",
                "invalid-request":
                    "The identifiers could not be used for a lookup. Nothing was billed.",
                "fetch-data-error":
                    "The lookup failed upstream and was not billed. It is safe to retry.",
            }).find((entry) => entry[0] === jobCode)?.[1];
            const topMessage = utils.json.optionalGet(raw, "$.message");
            const message = typeof errorMessage === "string" &&
                    errorMessage !== ""
                ? errorMessage
                : typeof topMessage === "string" && topMessage !== ""
                ? topMessage
                : jobMessage ?? "Reverse Contact API error";
            return {
                message,
                ...(code !== undefined ? { code } : {}),
                ...(details !== undefined ? { details } : {}),
                raw,
            };
        },
    },
});
