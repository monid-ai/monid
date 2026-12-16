import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { dollarModel } from "../../usage.ts";
import { zValyuContentsBody } from "./schema/inputs.ts";

/** POST /v1/contents — Valyu Contents */
export default defineEndpoint({
    meta: {
        displayName: "Valyu Contents",
        summary: "Extract markdown, summaries, or structured data from URLs.",
        description: "Synchronously extract content from up to 10 HTTP/HTTPS " +
            "URLs. Request raw markdown, a summary, guided summarization, or " +
            "structured extraction with a JSON schema. Optionally capture " +
            "screenshots, control cache freshness with max_age or " +
            "historical_cache, and choose extraction effort for " +
            "JavaScript-heavy pages. Per-URL status and failure reasons " +
            "remain in the output.",
        docsUrl: "https://docs.valyu.ai/api-reference/endpoint/contents",
        categories: ["web-extraction"],
        notes: [
            "$0.00125 (0.2 credits) per successfully extracted URL, or " +
            "$0.00375 (0.6 credits) per URL when summary processing is " +
            "enabled (if AI summary fails, only the $0.00125 base applies). " +
            "Failed and not_found URLs are free; total_cost_dollars is the " +
            "authoritative receipt.",
            "Synchronous only: async: true and webhook_url are rejected. " +
            "max_age cannot be combined with historical_cache. HTTP 206 " +
            "preserves partial successes; HTTP 422 means all URLs failed " +
            "and settles zero usage.",
        ],
    },
    request: { method: "POST", path: "/v1/contents" },
    input: {
        schema: {
            body: zValyuContentsBody.omit({ webhook_url: true }).extend({
                urls: zValyuContentsBody.shape.urls.max(10),
                async: z.literal(false)
                    .describe("Synchronous binding only; omit or pass false.")
                    .optional(),
            }).strict(),
        },
    },
    usage: {
        model: dollarModel,
        // Verified 2026-12-08 against https://docs.valyu.ai/pricing:
        // 0.2 credits ($0.00125) base; 0.6 credits ($0.00375) with summary.
        estimate: ({ data }) => {
            const urls = data.input.body.urls;
            const unique = urls.filter((url, index) =>
                urls.indexOf(url) === index
            );
            const summary = data.input.body.summary;
            const withSummary = summary !== undefined && summary !== false;
            return {
                counts: {
                    CREDIT: unique.length *
                        (withSummary ? 3_750_000 : 1_250_000),
                },
            };
        },
    },
});
