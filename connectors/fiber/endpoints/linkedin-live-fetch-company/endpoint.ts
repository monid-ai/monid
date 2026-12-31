import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompanyLiveFetchBody } from "./schema/inputs.ts";

/**
 * POST /v1/linkedin-live-fetch/company/single — one live company lookup,
 * served as `fiber#company/live-profile` (the native Monid endpoint's
 * name). A company that does not exist is billed like the profile
 * endpoint's miss; `lifecycle.start` and `usage.evidence` are the profile
 * endpoint's fns, byte for byte (one fnTable entry each).
 */
export default defineEndpoint({
    meta: {
        displayName: "Live LinkedIn Company",
        summary: "Fetch a company's LinkedIn page live: firmographics, " +
            "headcount, industry, locations.",
        description: "Fetch a company's LinkedIn page in real time from a " +
            "slug, company URL, LinkedIn organization ID, or Fiber company " +
            "ID. Returns { output: { company, isCached404, servedFromCache " +
            "} } — name, description, website and domains, industry, " +
            "employee count, headquarters and office locations, founding " +
            "year, specialties, follower count, and logo. servedFromCache " +
            "is true when the answer is a saved copy rather than a live " +
            "fetch. isCached404 is true when LinkedIn no longer has the " +
            "company page and Fiber returned its last saved copy, which may " +
            "be out of date. Set getHistoricalHeadcount for employee count " +
            "over time " +
            "and growth trends. Use fiber#company/match first when you only " +
            "have a name or domain.",
        docsUrl: "https://api.fiber.ai/ai-docs/companyLiveEnrich.md",
        categories: ["linkedin", "company-enrichment"],
        notes: [
            "A company that does not exist answers { output: { found: " +
            "false, message } } and is charged like a found one.",
        ],
    },
    endpoint: "/company/live-profile",
    request: { method: "POST", path: "/linkedin-live-fetch/company/single" },
    input: { schema: { body: zCompanyLiveFetchBody.strict() } },
    lifecycle: {
        start: async ({ utils, logger }) => {
            const res = await utils.request();
            const said = utils.json.optionalGet(res.body, "$.message");
            const message = typeof said === "string" ? said : "";
            const lower = message.toLowerCase();
            if (
                res.status === 404 &&
                (lower.startsWith("the requested profile was not found") ||
                    lower.startsWith("the requested company was not found"))
            ) {
                const receipt = utils.json.optionalGet(
                    res.body,
                    "$.chargeInfo",
                );
                const miss = { output: { found: false, message } };
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    providerHttpStatus: 404,
                    output: receipt !== null && typeof receipt === "object" &&
                            !Array.isArray(receipt)
                        ? utils.json.merge(miss, { chargeInfo: receipt })
                        : miss,
                };
            }
            if (res.status < 200 || res.status >= 300) {
                if (res.status === 404) {
                    logger.warn(
                        "fiber live lookup: a 404 that is not Fiber's " +
                            "not-found answer; returned as an error",
                        { message: message.slice(0, 200) },
                    );
                }
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const found = utils.json.optionalGet(res.body, "$.output.found");
            const company = utils.json.optionalGet(
                res.body,
                "$.output.company",
            );
            const answered = found === true ||
                (company !== null && typeof company === "object" &&
                    !Array.isArray(company));
            if (!answered) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const method = utils.json.optionalGet(
                res.body,
                "$.chargeInfo.method",
            );
            const charged = utils.json.optionalGet(
                res.body,
                "$.chargeInfo.creditsCharged",
            );
            const free = method === "free" || method === "credits-refunded" ||
                charged === 0;
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: utils.json.merge(res.body, {
                    output: { servedFromCache: free },
                }),
            };
        },
    },
    usage: {
        /** `liveEnrichCompany` — 2 credits per lookup, found or not (Fiber
         *  platform default, confirmed against Fiber's usage ledger). A
         *  receipt that says Fiber charged nothing counts 0. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "company lookup",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: () => ({ counts: { "RESULT": 1 } }),
        evidence: ({ data, utils }) => {
            const method = utils.json.optionalGet(
                data.output,
                "$.chargeInfo.method",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.chargeInfo.creditsCharged",
            );
            const free = method === "free" || method === "credits-refunded" ||
                charged === 0;
            return { counts: { "RESULT": free ? 0 : 1 } };
        },
    },
});
