import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPhoneFindBody } from "./schema/inputs.ts";

/** Boomerang Mobile Finder, one LinkedIn member —
 *  `enrichment.mobile-finder.single`. Async (provider lifecycle). */
export default defineEndpoint({
    meta: {
        displayName: "Find Mobile Number",
        summary: "Find a person's mobile phone number from their LinkedIn URL.",
        description: "Find one person's mobile phone number from their " +
            "LinkedIn profile URL. Returns { id, status, found, " +
            "phoneFound, creditsUsed, outputJson: [ { phone_numbers[], " +
            "prospect_status, requested_linkedin_url } ] }. Set " +
            "options.region to 'exclude' to skip US and UK numbers. " +
            "Charged only when a number is found (found: 1); a miss " +
            "completes with found: 0 and is free. Suited for " +
            "call-ready contact records. A name, email or company URL " +
            "is refused with HTTP 400.",
        docsUrl: "https://app.theboomerang.co/docs/api#tag/mobile-finder",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "Typically completes in 15-60 seconds.",
        ],
    },
    endpoint: "/phone/find",
    request: { method: "POST", path: "/requests/single" },
    input: {
        schema: { body: zPhoneFindBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                type: "enrichment.mobile-finder.single",
            }),
        }),
    },
    usage: {
        /** USD 0.1 per number found — Boomerang's list rate (GET
         *  /api/v1/pricing, 2026-12-04). A miss draws nothing (observed
         *  2026-11-20). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "numbers found",
            consumes: { credit: "default", amount: 0.1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.found");
            return {
                counts: {
                    RESULT: typeof found === "number" && found > 0 ? 1 : 0,
                },
            };
        },
    },
});
