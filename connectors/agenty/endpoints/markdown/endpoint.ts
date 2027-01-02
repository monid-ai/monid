import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zMarkdownBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Page to Markdown",
        summary: "Render a URL in a browser and return clean, LLM-ready " +
            "Markdown.",
        description: "Load a page in a real browser, run its JavaScript, " +
            "strip the boilerplate (navigation, header, footer, scripts, " +
            "forms, iframes) and return the main content as Markdown in " +
            "`result`. Relative links are made absolute and external links " +
            "and inline base64 images are dropped by default; each is a " +
            "switch. `ignoreTags` replaces the list of stripped tags, " +
            "`waitFor` waits for a selector or a delay before reading, and " +
            "`proxy` loads the page from a chosen country.",
        categories: ["web-scraping", "web-extraction"],
    },
    request: { method: "POST", path: "/markdown" },
    input: { schema: { body: zMarkdownBody } },
    usage: {
        /** 5 credits per page: the browser-rendering rate
         *  (agenty.com/pricing, 2026-12-16). Estimate/evidence are
         *  compiler-synthesized (flat model). */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "rendered pages",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
