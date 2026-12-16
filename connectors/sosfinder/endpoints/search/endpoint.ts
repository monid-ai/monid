import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSosfinderSearchQueryParams } from "./schema/inputs.ts";

/**
 * SOSfinder entity search — `GET https://api.sosfinder.com/search`.
 *
 * One live Secretary of State lookup, normalized. Billed per ANSWERED
 * lookup: the evidence fn below is SOSfinder's charge policy
 * (`charge_policy.is_our_failure`) read off the body, so a blocked or
 * failed registry settles at zero exactly when SOSfinder does not charge.
 */
export default defineEndpoint({
    meta: {
        displayName: "SOSfinder Business Entity Search",
        summary: "Look up a US business in any state's Secretary of State " +
            "registry — status, agent, officers, filings.",
        description: "Live search of one US state's Secretary of State " +
            "business registry by entity name (or by the state's registry " +
            "id), answered in one fixed schema for all 50 states and DC. " +
            "Returns `bestMatch` (the top record, or null) and `results` " +
            "(the best match first, then similar filings), each a 60+ " +
            "field record: legal name, `entityId`, `status`, `standing`, " +
            "`entityType`, `formationDate`, `dissolutionDate`, " +
            "`jurisdiction`, `registeredAgentName` and address, " +
            "`officers[]` (name, title, address), principal and mailing " +
            "addresses, `filings[]`, `filingHistory[]`, `annualReports[]`, " +
            "`documents[]` (filing PDFs), `sosUrl`, and the state's " +
            "untouched record under `raw`. Fields a state does not publish " +
            "come back null (or [] for lists). Data is fetched from the " +
            "registry at call time, never cached. Use it to verify that a " +
            "company exists and is active / in good standing, to find its " +
            "registered agent or officers, or to resolve a name to the " +
            "state's entity id. A name search returns a ranked list; pass " +
            "`by` with an id to fetch exactly one record. For liens filed " +
            "against a business, use /ucc/search.",
        docsUrl: "https://sosfinder.com/docs/entity-search",
        notes: [
            "`success: false` with an `error` mentioning no match is a " +
            "genuine zero-result answer from the registry (charged); " +
            "`blocked: true` means the registry blocked or timed out " +
            "(not charged) — retry later.",
            "Each record repeats the state's original fields under `raw`, " +
            "so responses for broad names can be large.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: { schema: { queryParams: zSosfinderSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "answered lookups",
            description: "registry lookups SOSfinder charges for (a " +
                "blocked registry, maintenance, or a scraper failure " +
                "counts zero)",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** SOSfinder's charge policy (SoS API charge_policy.py), verbatim
         *  in order. Non-2xx never reaches here (the engine zero-bills it).
         *  Shared byte-for-byte with sosfinder#ucc/search → ONE fn entry. */
        evidence: ({ data, utils }) => {
            const customerError =
                /is required|invalid search type|invalid document id|no searchable characters|too broad|\brefine\b|will return \d+ entries|must be numeric|ids are the|unsupported state|endpoint not found/i;
            const broken =
                /failed|timed? ?out|did not (answer|respond)|answered HTTP|returned HTTP|unavailable|could not|refused|captcha|turnstile|cookie mint/i;
            const noMatch =
                /\bno (matching|entity|results?|record)\b|\bnot found\b|has no record/i;
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                return { counts: { RESULT: 1 } };
            }
            const errorMessage = utils.json.optionalGet(
                body,
                "$.ErrorMessage",
            );
            if (
                errorMessage !== undefined && errorMessage !== null &&
                errorMessage !== "" && errorMessage !== false &&
                errorMessage !== 0
            ) {
                return {
                    counts: {
                        RESULT: typeof errorMessage === "string" &&
                                customerError.test(errorMessage)
                            ? 1
                            : 0,
                    },
                };
            }
            const halted = ["$.maintenance", "$.blocked"]
                .map((path) => utils.json.optionalGet(body, path))
                .some((value) => Boolean(value));
            if (halted) {
                return { counts: { RESULT: 0 } };
            }
            const answered = [
                "$.bestMatch",
                "$.results",
                "$.data",
                "$.similarResults",
            ]
                .map((path) => utils.json.optionalGet(body, path))
                .some((value) =>
                    Array.isArray(value)
                        ? value.length > 0
                        : value !== null && typeof value === "object"
                        ? Object.keys(value).length > 0
                        : Boolean(value)
                );
            if (answered) {
                return { counts: { RESULT: 1 } };
            }
            const success = utils.json.optionalGet(body, "$.success");
            const errorField = utils.json.optionalGet(body, "$.error");
            const error = errorField
                ? errorField
                : utils.json.optionalGet(body, "$.message");
            if (success === false && Boolean(error)) {
                if (typeof error !== "string" || broken.test(error)) {
                    return { counts: { RESULT: 0 } };
                }
                return {
                    counts: {
                        RESULT: noMatch.test(error) || customerError.test(error)
                            ? 1
                            : 0,
                    },
                };
            }
            return { counts: { RESULT: 1 } };
        },
    },
});
