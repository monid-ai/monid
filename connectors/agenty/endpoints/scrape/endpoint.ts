import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zScrapeBody } from "./schema/inputs.ts";

/**
 * `POST /scrape` — named fields off one page by CSS selector.
 *
 * BILLING (design D26/D29): Agenty bills 1 credit for a plain fetch and 5
 * for a browser render (agenty.com/pricing, 2026-12-16). The render is
 * INPUT-gated — `render` defaults to true, and a `proxy` always loads the
 * page in the browser even with `render: false` — so the model names it as
 * its own line on top of the base fetch, and estimate and evidence read
 * the same rule off the validated body. The vendor charges every 2xx at
 * the request's rate whatever the selectors matched, so evidence does not
 * look at the output.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Fields",
        summary: "Read named fields off a page by CSS selector, in a " +
            "browser or a plain fetch.",
        description: "Give a URL and a list of fields — a name and a CSS " +
            "selector each — and get back `{url, status, result}`, where " +
            "`result` maps every field name to the matched value: the " +
            "element's text, its inner HTML, or an attribute (href and src " +
            "made absolute), the first match or, with `multiple`, all of " +
            "them. A field that matches nothing is null. Pages render in a " +
            "real browser by default; `render: false` reads the static " +
            "HTML with a plain fetch for a fifth of the price.",
        notes: [
            "`status` is the target page's own HTTP status; a 404 or 403 " +
            "page that still returned HTML is a successful, charged scrape " +
            "with null fields.",
            "`proxy` loads the page in the browser even when render is " +
            "false, so it is charged at the browser rate.",
        ],
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/scrape" },
    input: {
        schema: {
            // connector tightening (the vendor mirror has no minItems) and
            // the vendor's verified render default, materialized here so
            // the billing hooks read it instead of assuming it
            body: zScrapeBody.extend({
                fields: zScrapeBody.shape.fields.unwrap().min(1),
                render: zScrapeBody.shape.render.unwrap().default(true),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                page: {
                    kind: UsageModelKind.PER_CALL,
                    label: "page",
                    description: "the page fetch, charged on every " +
                        "successful scrape",
                    consumes: { credit: "default", amount: 1 },
                },
                browser_render: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    label: "browser rendering",
                    description: "loading the page in a real browser — " +
                        "the default, and always when a proxy is set",
                    consumes: { credit: "default", amount: 4 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const plain = !body.render && !body.proxy;
            return { counts: { browser_render: plain ? 0 : 1 } };
        },
        evidence: ({ data }) => {
            const body = data.input.body;
            const plain = !body.render && !body.proxy;
            return { counts: { browser_render: plain ? 0 : 1 } };
        },
    },
});
