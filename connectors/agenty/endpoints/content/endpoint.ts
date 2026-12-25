import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zContentBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Rendered HTML",
        summary: "Render a URL in a browser and return the final HTML.",
        description: "Load a page in a real browser and return its HTML " +
            "after every script has run — the DOM a visitor sees, not the " +
            "server's first response — in `result`, with the page's HTTP " +
            "status and title in `meta`. Use it for JavaScript-built pages " +
            "a plain fetch cannot read. `waitFor` waits for a selector or " +
            "a delay, `goToOptions.waitUntil` picks when navigation counts " +
            "as done, and `proxy` loads the page from a chosen country.",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/content" },
    input: { schema: { body: zContentBody } },
    usage: {
        /** 5 credits per page: the browser-rendering rate
         *  (agenty.com/pricing, 2026-12-16). */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "rendered pages",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
