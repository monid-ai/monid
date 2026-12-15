import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHttpBody } from "./schema/inputs.ts";

/**
 * `POST /api/v1` with `requestType: "request"` — a direct HTTP request with
 * a real browser's TLS and header fingerprint, sent from a residential
 * proxy, no rendering. The cheapest Scrappey call (0.1 credit) and the
 * fastest (about 5 s): the right tool for JSON APIs, sitemaps, feeds and
 * static HTML. Relayed verbatim.
 *
 * BILLING: one flat line of 0.1 credit per successful request. Nothing on
 * this endpoint can add a surcharge (no browser, so no captcha solving and
 * no autoparse).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrappey HTTP Request",
        summary: "Fast, cheap HTTP request with a browser fingerprint and " +
            "residential proxy — for APIs and static pages.",
        description: "Send a GET, POST, PUT, PATCH or DELETE to any URL " +
            "without a browser: the request carries a real browser's TLS " +
            "and header fingerprint and leaves from a residential proxy " +
            "in the country you pick. Returns the status code, final URL, " +
            "raw response body, response headers and cookies, plus " +
            "Markdown or regex matches when asked. About 5 seconds and a " +
            "tenth of the price of a browser request — use it for JSON " +
            "APIs, feeds, sitemaps and pages that do not need " +
            "JavaScript. Failed requests are not charged.",
        docsUrl: "https://docs.scrappey.com/docs/direct-http-request",
        categories: ["web-scraping"],
        notes: [
            "Pages that need JavaScript or a browser verification step " +
            "fail with CODE-0062 (not charged); use scrappey#request or " +
            "scrappey#markdown for those.",
            "postData is sent only with request.post, request.put and " +
            "request.patch.",
        ],
    },
    endpoint: "/http",
    request: { method: "POST", path: "/v1" },
    input: {
        schema: { body: zHttpBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                ...(typeof data.input.body === "object" &&
                        data.input.body !== null &&
                        !Array.isArray(data.input.body)
                    ? data.input.body
                    : {}),
                requestType: "request",
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "HTTP request",
            description: "a successful direct HTTP request",
            consumes: { credit: "default", amount: 0.1 },
        },
    },
});
