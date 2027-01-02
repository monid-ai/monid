import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { attiqoEstimate, attiqoEvidence } from "../../schema/receipt.ts";
import { zRegulatoryUpdatesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Indian Regulatory Updates (RBI & SEBI)",
        summary:
            "Normalized, HTML-stripped recent notices and press releases from official RBI and SEBI RSS feeds.",
        description:
            "Returns cached, deduplicated regulatory updates from official Reserve Bank of India (RBI) " +
            "and SEBI RSS feeds with HTML markup stripped and tender notices excluded by default " +
            "(pass kind: 'tender' to include tenders). Useful for fast, clean JSON polling without parsing XML. " +
            "Scope limit: covers RBI and SEBI RSS entries only (titles, links, kinds, and published timestamps). " +
            "It does NOT cover CBIC, CBDT, MCA, or DGFT circulars and does NOT extract PDF body text.",
        docsUrl: "https://attiqo-store.pages.dev/docs",
        categories: ["government-data", "news-search"],
        notes: [
            "50 INR paise per charged call; 0 paise on stale data or non-2xx errors.",
            "Freshness window: 9 hours (`max_age_hours: 9`).",
            "Tenders are excluded unless `kind: 'tender'` is explicitly requested.",
        ],
    },
    endpoint: "/regulatory-updates",
    request: { method: "POST", path: "/v1/run/in.regulatory.updates" },
    input: { schema: { body: zRegulatoryUpdatesBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 50 },
            label: "charged call",
            description: "1 when charged_paise > 0, 0 otherwise.",
        },
        estimate: attiqoEstimate,
        evidence: attiqoEvidence,
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/v1/run/in.regulatory.updates",
                headers: { "Idempotency-Key": data.run.runId },
                body: {
                    version: 1,
                    max_price_paise: 50,
                    payload: data.input.body ?? {},
                },
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
