import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWebUnlockerBody } from "./schema/inputs.ts";

/**
 * `POST /v1/tools/fetch/webpage` — Anchor Web Unlocker.
 *
 * Sessionless: no browser is created on the account, nothing counts against
 * the concurrent-browser limit, and nothing is left running after the call.
 * The answer is the page itself, not a JSON envelope (`text/html` for a web
 * page), which the engine's sniffing decode hands back as a string.
 *
 * BILLING: a flat 0.00095 credit per `200` answer ($0.95 per 1,000 pages at
 * $1 per credit); every `4xx` and `5xx` is free
 * (docs.anchorbrowser.io/advanced/web-unlocker#web-unlocker-pricing). That
 * is exactly the engine's own rule (vendor non-2xx settles at zero), so the
 * model is a plain PER_CALL. The answer carries no meter to consolidate.
 */
export default defineEndpoint({
    meta: {
        displayName: "Anchor Web Unlocker",
        summary: "Rendered HTML of any URL, through bot protection and " +
            "CAPTCHAs.",
        description: "Fetch the fully rendered HTML of one URL with a " +
            "single call. Anchor loads the page in stealth Chromium behind a " +
            "residential proxy, solves Cloudflare, reCAPTCHA, FunCaptcha, " +
            "DataDome, Kasada, Akamai and PerimeterX challenges, dismisses " +
            "cookie banners, waits for client-side rendering, and returns " +
            "the HTML as a string. Use it for pages that block plain HTTP " +
            "clients or need JavaScript to render. It returns raw HTML only: " +
            "no Markdown conversion, no extraction, one URL per call. " +
            "Billed only when the page comes back.",
        notes: [
            "Most pages answer in a few seconds. A page behind a CAPTCHA " +
            "takes longer, up to about two minutes.",
            "An unreachable host or an unsolved challenge answers 422 and " +
            "costs nothing.",
            "The page comes back as text. Binary targets such as PDFs and " +
            "file downloads are billed but do not survive as text, so use " +
            "it for HTML, JSON, XML and plain-text pages.",
            "A page still loading at Anchor's deadline comes back with " +
            "what has rendered so far, and is billed. Set " +
            "`options.return_partial_on_timeout` to false to get a 504 " +
            "instead.",
        ],
        docsUrl: "https://docs.anchorbrowser.io/advanced/web-unlocker",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/tools/fetch/webpage" },
    input: { schema: { body: zWebUnlockerBody } },
    /** Anchor caps a request at about two minutes and asks clients for at
     *  least 120 s; 150 s leaves room for the response to arrive. */
    timeouts: { requestMs: 150_000, runMs: 160_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "page",
            description: "one page returned with status 200",
            consumes: { credit: "default", amount: 0.00095 },
        },
    },
});
