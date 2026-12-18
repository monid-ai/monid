import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLinksBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract Links",
        summary: "Every link on a rendered page, optionally with anchor " +
            "text and context.",
        description: "Load a page in a real browser and collect its links, " +
            "including those added by JavaScript. By default `result` is " +
            "the list of URLs. With `details` (or a `filter` other than " +
            "all) each link is an object — absolute URL, anchor text, " +
            "title, rel values, internal or external, nofollow / " +
            "sponsored / ugc flags, opens-in-new-tab, the page section it " +
            "sits in (nav, header, main, footer, aside, body), the nearest " +
            "heading, and its position — beside a `summary` of totals. " +
            "`filter` keeps internal or external links only.",
        notes: [
            "The output has two shapes: a plain URL list in `result` when " +
            "details is false and filter is all, otherwise `{url, " +
            "summary, result}` with one object per link.",
        ],
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/links" },
    input: { schema: { body: zLinksBody } },
    usage: {
        /** 5 credits per page: a URL is always rendered in the browser
         *  (agenty.com/pricing, 2026-12-16). */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "rendered pages",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
