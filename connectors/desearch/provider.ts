import { defineProvider, presets } from "@shared/core";

/**
 * Desearch — real-time search over X (Twitter), Reddit and the open web,
 * plus page extraction, over `https://api.desearch.ai` with the API key
 * sent as the raw `Authorization` header value (no `Bearer` prefix).
 *
 * Rate card (https://api.desearch.ai/pricing.json, read 2026-12-08): every
 * price is in US dollars, so the one credit pool IS dollars. Each endpoint
 * pins its unit price from that file.
 *
 * The vendor meter (design D27): a billed JSON OBJECT response carries
 * `cost_usd` (plus `usage_count`, `service`, `currency`) in the body; JSON
 * arrays and text bodies carry the same numbers only in `X-Desearch-*`
 * response headers, which a synchronous endpoint's fns never see. So the
 * provider `consolidate` claims `cost_usd` when the body has it and strips
 * the four billing fields out of the payload; array and text endpoints
 * settle on the derived fold.
 *
 * Vendor non-2xx is DATA: errors arrive as `{detail: "..."}`, a FastAPI
 * validation list `{detail: [{msg, ...}]}`, or `{error: "..."}` (402
 * `insufficient_balance`); `output.fromError` normalizes all three. The
 * vendor does not charge a non-2xx answer.
 */
export default defineProvider({
    name: "desearch",
    meta: {
        displayName: "Desearch",
        summary: "Real-time X (Twitter), Reddit and web search, plus page " +
            "extraction, in one API.",
        description: "Desearch is a real-time search API for agents: " +
            "keyword search over live X (Twitter) posts with advanced " +
            "operators and engagement filters, single post lookup by id, " +
            "Reddit post search, web search results (title, link, " +
            "snippet), and clean text or Markdown extraction of any " +
            "public URL. Results come back as structured JSON with full " +
            "post, author and engagement fields. Pay per result: X posts " +
            "are billed per post returned, web searches per search, pages " +
            "per page.",
        homepageUrl: "https://www.desearch.ai",
        docsUrl: "https://www.desearch.ai/docs",
        categories: ["web-search", "twitter"],
    },
    auth: {
        inject: presets.auth.header("Authorization"),
    },
    request: { baseUrl: "https://api.desearch.ai" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        /** THE credit system (design D26): Desearch prices in US dollars. */
        credits: { default: { label: "US dollars" } },
        /** The vendor's own claim (design D27): `cost_usd` on JSON object
         *  bodies. Arrays and text carry it only in headers — no claim, the
         *  derived fold settles. The four billing fields leave the payload. */
        consolidate: ({ data, utils }) => {
            const out = data.output;
            if (out === null || typeof out !== "object" || Array.isArray(out)) {
                return { credits: {} };
            }
            const cost = utils.json.pluck(out, "$.cost_usd");
            const count = utils.json.pluck(cost.rest, "$.usage_count");
            const service = utils.json.pluck(count.rest, "$.service");
            const currency = utils.json.pluck(service.rest, "$.currency");
            const total = typeof cost.value === "number" &&
                    Number.isFinite(cost.value) && cost.value > 0
                ? cost.value
                : undefined;
            return {
                credits: { ...(total !== undefined ? { default: total } : {}) },
                output: currency.rest,
            };
        },
    },
    output: {
        /** `{detail: string}`, `{detail: [{msg}]}` (422 validation) or
         *  `{error: string}` (402 insufficient_balance). */
        fromError: ({ data, utils }) => {
            const detail = utils.json.optionalGet(data.output, "$.detail");
            const error = utils.json.optionalGet(data.output, "$.error");
            const listed = Array.isArray(detail)
                ? detail.map((d) =>
                    d !== null && typeof d === "object" && !Array.isArray(d) &&
                        typeof d.msg === "string"
                        ? d.msg
                        : ""
                ).filter((m) => m !== "").join("; ")
                : "";
            const text = [detail, listed, error].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string" ? text : "Desearch error",
                raw: data.output,
            };
        },
    },
});
