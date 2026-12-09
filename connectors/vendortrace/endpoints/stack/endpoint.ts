import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

/** GET /v1/stack — Get company signals by domain */
export default defineEndpoint({
    meta: {
        displayName: "Get company signals by domain",
        summary:
            "Enrich a B2B domain with AI search crawlability (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Cloudflare AI Crawl Control, llms.txt, JS-only SPA), Trust Center (Vanta, Drata, SafeBase, SOC 2), tech stack, hiring triggers, pricing motion (PLG/Enterprise/SSO), paid ad tags, and status/changelog velocity.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/stack" },
    input: { schema: { queryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "resolved domains",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
