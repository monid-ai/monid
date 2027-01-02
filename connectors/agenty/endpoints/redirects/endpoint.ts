import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRedirectsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Trace Redirects",
        summary: "Follow a URL's redirect chain hop by hop.",
        description: "Request a URL without following redirects " +
            "automatically and record every hop: its URL, HTTP status, " +
            "response time in milliseconds, and Location target. Returns " +
            "the `finalUrl` and its `status`, the number of `hops`, " +
            "whether the chain `loop`s back on itself, and the full " +
            "`redirects` list. Use it to resolve short links, audit " +
            "301/302 chains, and check canonical URLs.",
        notes: [
            "At most 20 redirects are followed, each request with a 15 " +
            "second timeout; a URL that cannot be fetched at all answers " +
            "400 and is not charged.",
        ],
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/redirects" },
    input: { schema: { body: zRedirectsBody } },
    usage: {
        /** 1 credit per call: plain HTTP requests, no browser
         *  (agenty.com/pricing, 2026-12-16). */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "traces",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
