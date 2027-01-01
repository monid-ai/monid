import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zProfileLiveFetchBody } from "./schema/inputs.ts";

/**
 * POST /v1/linkedin-live-fetch/profile/single — one live profile lookup,
 * served as `fiber#person/live-profile` (the native Monid endpoint's name).
 *
 * Fiber answers a profile that does not exist with HTTP 404 and no
 * receipt, and charges 2 credits for it (measured by Monid, 2026-12-16 and
 * 2026-12-18). The engine zero-bills every non-2xx, so `lifecycle.start`
 * turns exactly that answer into HTTP 200 `{output: {found: false,
 * message}}` (providerHttpStatus 404), billed as one lookup like Fiber
 * bills it. A receipt on that 404 (none seen so far) is kept, so the claim
 * and the zero-receipt rule apply: a free one bills 0. The same fn source
 * runs on the company endpoint, so the two intern to one fnTable entry.
 */
export default defineEndpoint({
    meta: {
        displayName: "Live LinkedIn Profile",
        summary: "Fetch a person's LinkedIn profile live: work history, " +
            "education, skills, location.",
        description: "Fetch a person's LinkedIn profile in real time from " +
            "a slug, profile URL, Sales Navigator URN, or LinkedIn user ID. " +
            "Returns { output: { found, profile, isCached404, " +
            "servedFromCache } } — name, headline, current and past jobs " +
            "(titles, companies, dates), education, skills, location, " +
            "follower count, and profile picture. servedFromCache is true " +
            "when the answer is a saved copy rather than a live fetch. " +
            "isCached404 is true when LinkedIn no longer has the profile " +
            "and Fiber returned its last saved copy, which may be out of " +
            "date. Set " +
            "getDetailedWorkExperience to also get each employer's domain, " +
            "size, and revenue estimate. Use this when freshness matters " +
            "(job changes, profiles not yet indexed); it does NOT return " +
            "emails or phone numbers — chain to fiber#person/contact-lite " +
            "for those.",
        docsUrl: "https://api.fiber.ai/ai-docs/profileLiveEnrich.md",
        categories: ["linkedin", "people-enrichment"],
        notes: [
            "A profile that does not exist answers { output: { found: " +
            "false, message } } and is charged like a found one.",
        ],
    },
    endpoint: "/person/live-profile",
    request: { method: "POST", path: "/linkedin-live-fetch/profile/single" },
    input: { schema: { body: zProfileLiveFetchBody.strict() } },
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
        /** `liveEnrichPerson` — 2 credits per lookup, found or not (Fiber
         *  platform default, confirmed against Fiber's usage ledger). A
         *  receipt that says Fiber charged nothing counts 0: the engine
         *  prunes a zero claim and would settle the card otherwise. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "profile lookup",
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
