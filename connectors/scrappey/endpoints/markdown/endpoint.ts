import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMarkdownBody } from "./schema/inputs.ts";

/**
 * `POST /api/v1` `request.get` with `markdown: true` — one URL into clean,
 * LLM-ready Markdown. The endpoint pins the command, asks for Markdown and
 * sends `filter` so Scrappey drops the HTML, text, cookies and headers it
 * would otherwise return; `fromResponse` keeps only what a reader needs.
 *
 * BILLING: as `scrappey#request` — a browser or an HTTP base line read from
 * `solution.type` (kept by Scrappey whatever the filter), plus the
 * captcha surcharge in tenths of a credit. No input-gated surcharge here.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrappey Markdown",
        summary: "Turn any URL into clean Markdown, rendered in a real " +
            "browser with residential proxies.",
        description: "Fetch a web page and get it back as clean Markdown " +
            "for an LLM — headings, lists, tables and (optionally) links " +
            "and images, without scripts, styles or page chrome. The page " +
            "is rendered in a real browser on a residential proxy, so " +
            "JavaScript-heavy and protected sites come back complete; set " +
            "requestType 'request' for static pages at a tenth of the " +
            "price. Choose the proxy country, pass cookies or headers, " +
            "run browser actions first (accept a banner, click 'load " +
            "more', scroll), and let captchas be solved automatically. " +
            "Returns the final URL, the status code and the Markdown. " +
            "Failed requests are not charged.",
        docsUrl: "https://docs.scrappey.com/docs/request-get",
        categories: ["web-scraping"],
    },
    endpoint: "/markdown",
    request: { method: "POST", path: "/v1" },
    input: {
        schema: { body: zMarkdownBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                ...(typeof data.input.body === "object" &&
                        data.input.body !== null &&
                        !Array.isArray(data.input.body)
                    ? data.input.body
                    : {}),
                cmd: "request.get",
                markdown: true,
                filter: ["markdown", "currentUrl", "statusCode"],
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                browser_request: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    label: "browser request",
                    description: "a successful request rendered in a real " +
                        "browser",
                    consumes: { credit: "default", amount: 1 },
                },
                http_request: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    label: "HTTP request",
                    description: "a successful direct HTTP request " +
                        "(requestType 'request')",
                    consumes: { credit: "default", amount: 0.1 },
                },
                additional_cost: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CREDIT,
                    label: "surcharge (tenths of a credit)",
                    description: "solution.additionalCost × 10 — " +
                        "automatically solved captchas (+0.6 to +2)",
                    consumes: { credit: "default", amount: 0.1 },
                },
            },
        },
        estimate: ({ data }) => {
            const http = data.input.body.requestType === "request" ? 1 : 0;
            return {
                counts: {
                    browser_request: 1 - http,
                    http_request: http,
                    additional_cost: 0,
                },
            };
        },
        evidence: ({ data, utils }) => {
            const type = utils.json.optionalGet(data.output, "$.solution.type");
            const extra = utils.json.optionalNum(
                data.output,
                "$.solution.additionalCost",
            ) ?? 0;
            const http = type === "request" ? 1 : 0;
            return {
                counts: {
                    browser_request: 1 - http,
                    http_request: http,
                    additional_cost: Math.round(extra * 10),
                },
            };
        },
    },
    output: {
        fromResponse: ({ data, utils }) => {
            const url = utils.json.optionalGet(
                data.output,
                "$.solution.currentUrl",
            );
            const status = utils.json.optionalGet(
                data.output,
                "$.solution.statusCode",
            );
            const markdown = utils.json.optionalGet(
                data.output,
                "$.solution.markdown",
            );
            return {
                url: typeof url === "string" ? url : null,
                // browser requests carry no statusCode (live, 2026-12-15);
                // direct HTTP requests do
                ...(typeof status === "number" ? { statusCode: status } : {}),
                markdown: typeof markdown === "string" ? markdown : "",
            };
        },
    },
});
