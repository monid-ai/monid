import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zScrapeBody } from "./schema/inputs.ts";

/** `POST /v1/scrape`. $0.001 per call; an error or a 404 is free. */
export default defineEndpoint({
    endpoint: "/scrape",
    meta: {
        displayName: "Stophy Page Read",
        summary: "Turn one page into Markdown.",
        description:
            "Read one public page as clean `markdown`, with its `metadata` (title, author, dates, final address). A page that needs JavaScript is opened in a browser. A blocked page is an error, never content.",
        docsUrl: "https://docs.stophy.dev/scrape",
        categories: ["web-scraping"],
        notes: ["$0.001 per call; an error or a 404 is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zScrapeBody },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
