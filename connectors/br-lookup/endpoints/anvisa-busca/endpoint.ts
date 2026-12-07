import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSearchText } from "../../schema/common.ts";

/** GET /v1/saude/anvisa — Search Brazil medicine registrations */
export default defineEndpoint({
    meta: {
        displayName: "Search Brazil medicine registrations",
        summary:
            "Search Brazil ANVISA medicine registrations by name or ingredient.",
        description:
            "Official source: ANVISA public medicine registry. Data date: field fetched_at, cached. Answers: search Brazil ANVISA medicine registrations by name or ingredient. Input: query q. Output fields: resultados. Example: /v1/saude/anvisa?q=glibenclamida. Price: US$0.002. Public reference data, not medical advice.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/saude/anvisa" },
    input: {
        schema: {
            queryParams: z.object({
                q: zSearchText,
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
