import { defineProvider, presets, Unit, UsageModelKind } from "@shared/core";

export default defineProvider({
    name: "vendortrace",
    meta: {
        displayName: "VendorTrace",
        summary: "Pay-as-you-go B2B company discovery and domain enrichment.",
        description:
            "Find indexed companies by observed technology, hiring, trust, pricing and marketing signals. Vendor detections include source evidence.",
        homepageUrl: "https://vendortrace.dev",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://vendortrace.dev" },
    usage: {
        credits: {
            default: {
                label: "VendorTrace credits",
                description: "One credit costs $0.01 at the published rate.",
            },
        },
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "non-empty responses",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const used = utils.json.optionalGet(
                data.output,
                "$.meta.credits_used",
            );
            return {
                counts: {
                    RESULT: typeof used === "number" && used > 0 ? 1 : 0,
                },
            };
        },
        consolidate: ({ data, utils }) => {
            const used = utils.json.optionalGet(
                data.output,
                "$.meta.credits_used",
            );
            const credits: Record<string, number> = {};
            if (typeof used === "number") credits.default = used;
            return { credits };
        },
    },
});
