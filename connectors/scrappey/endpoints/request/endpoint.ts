import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zRequestBody } from "./schema/inputs.ts";

/**
 * `POST /api/v1` with any request command — the full Scrappey request,
 * every documented option the gateway can safely pass (provider.ts says
 * which are left out and why). The response is relayed verbatim:
 * `{solution: {...}, timeElapsed, data: "success", session}`.
 *
 * BILLING: the base line depends on how the page was fetched, which the
 * vendor reports back as `solution.type` ("browser" | "request"), so the
 * two bases are 0|1 lines read from the response, estimated from
 * `requestType`. The surcharge line counts `solution.additionalCost` in
 * tenths of a credit; its estimate covers the one INPUT-gated surcharge,
 * autoparse (+5, or +1 with model "deepseek"). A solved captcha (+0.6 to +2)
 * is output-determined: the estimate cannot see it and promises 0.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrappey Request",
        summary: "Fetch any URL with full control: method, body, headers, " +
            "cookies, proxy country, browser actions, and output formats.",
        description: "Send a GET, POST, PUT, PATCH or DELETE to any URL " +
            "through a real browser (or, with requestType 'request', a " +
            "fast direct HTTP client) and get the full result: status " +
            "code, final URL, HTML, visible text, cookies, response " +
            "headers, and whatever extras you ask for — Markdown, links, " +
            "images, a screenshot, a PDF, a video of the run, regex " +
            "matches, captured background API responses, or AI-extracted " +
            "JSON in your own structure. Script the page with browser " +
            "actions (click, type, scroll, wait, run JavaScript, follow " +
            "links), pick the proxy country or bring your own proxy, and " +
            "let captchas be solved automatically. Use it when the " +
            "simpler Markdown, screenshot and HTTP endpoints are not " +
            "enough.",
        docsUrl: "https://docs.scrappey.com/docs/request-get",
        categories: ["web-scraping"],
        notes: [
            "postData is sent only with request.post, request.put and " +
            "request.patch.",
            "structure and model apply only when autoparse is true.",
            "proxyRegion applies only with proxyCountry 'UnitedStates'.",
        ],
    },
    endpoint: "/request",
    request: { method: "POST", path: "/v1" },
    input: {
        schema: { body: zRequestBody },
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
                    description: "solution.additionalCost × 10 — AI " +
                        "autoparse (+5 credits, +1 with deepseek) and " +
                        "automatically solved captchas (+0.6 to +2)",
                    consumes: { credit: "default", amount: 0.1 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const http = body.requestType === "request" ? 1 : 0;
            const ai = body.autoparse === true
                ? body.model === "deepseek" ? 10 : 50
                : 0;
            return {
                counts: {
                    browser_request: 1 - http,
                    http_request: http,
                    additional_cost: ai,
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
});
