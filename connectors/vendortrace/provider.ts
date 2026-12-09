import { defineProvider, presets, Unit, UsageModelKind } from "@shared/core";

export default defineProvider({
    name: "vendortrace",
    meta: {
        displayName: "VendorTrace",
        summary:
            "Pay-as-you-go B2B company signals: AI search crawlability, Trust Centers, tech stack, pricing motion, hiring, and GTM changes.",
        description:
            "Enrich and discover B2B companies across 7 verified signal layers: AI search readiness (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Cloudflare AI Crawl Control, llms.txt, JS-only SPA), Trust Centers (Vanta, Drata, SafeBase, SOC 2), tech stack, hiring triggers, pricing motion (PLG/Enterprise/SSO), ad tags, and status/changelog velocity.",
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
            const { value, rest: r1 } = utils.json.pluck(
                data.output,
                "$.meta.credits_used",
            );
            const { rest: r2 } = utils.json.pluck(r1, "$.meta.usd_cost");
            const { rest } = utils.json.pluck(r2, "$.meta.balance_usd");
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: rest,
            };
        },
    },
});
