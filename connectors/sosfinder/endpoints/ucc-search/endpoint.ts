import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSosfinderUccSearchQueryParams } from "./schema/inputs.ts";

/**
 * SOSfinder UCC lien search — `GET https://api.sosfinder.com/ucc/search`.
 *
 * One live UCC Article 9 search, 1 lookup per search however many liens
 * come back. The evidence fn is byte-identical to sosfinder#search's (the
 * same SOSfinder charge policy settles both), so it interns to ONE entry.
 */
export default defineEndpoint({
    meta: {
        displayName: "SOSfinder UCC Lien Search",
        summary: "Search a state's UCC Article 9 liens by debtor, secured " +
            "party, or file number.",
        description: "Live search of one state's UCC (Article 9) filing " +
            "office by debtor name, secured-party name, or file number. " +
            "Returns `results[]`, one per lien: `fileNumber`, " +
            "`filingType`, normalized `lienType` (ucc, federal_tax_lien, " +
            "state_lien, judgment_lien, farm_products, other_lien), " +
            "`status`, `isActive`, `filingDate`, `lapseDate`, every " +
            "debtor and secured party with address, the `collateral` " +
            "text, the full `history[]` of amendments / continuations / " +
            "terminations / assignments, and `documents[]` (filing " +
            "images), plus `count`, `total`, `truncated`, and the state's " +
            "`throughDate` (data current as of). Uses the state's own " +
            "search logic for names. Use it for lien checks before " +
            "lending or acquiring, confirming a lender's filing, or " +
            "finding what collateral a business has pledged. Costs one " +
            "lookup per search, however many liens are returned. For the " +
            "business's registry record (status, agent, officers), use " +
            "/search.",
        docsUrl: "https://sosfinder.com/docs/ucc-search",
        notes: [
            "Only the states listed by /ucc/states are covered; another " +
            "state answers HTTP 200 with `ErrorMessage` 'Unsupported state " +
            "for UCC search' and `supportedStates` (charged as a caller " +
            "error).",
            "A zero-match answer is `success: false` with an `error` " +
            "starting 'No matching UCC filings' (charged — the registry " +
            "answered).",
        ],
    },
    request: { method: "GET", path: "/ucc/search" },
    input: { schema: { queryParams: zSosfinderUccSearchQueryParams } },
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
