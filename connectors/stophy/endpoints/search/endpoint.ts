import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zSearchBody } from "./schema/inputs.ts";

/** `POST /v1/search`. $0.001 per call that returns results; an empty list is free. */
export default defineEndpoint({
    endpoint: "/search",
    meta: {
        displayName: "Stophy Web Search",
        summary: "Search the web.",
        description:
            "Search the web and get up to 10 results, each with `title`, `url`, `description` and, when known, `date`. To read a result in full, send its `url` to `stophy#scrape`.",
        docsUrl: "https://docs.stophy.dev/search",
        categories: ["web-search"],
        notes: ["$0.001 per call that returns results; an empty list is free."],
    },
    request: { method: "POST", path: "/v1/search" },
    input: {
        schema: {
            /** Stophy takes up to 100 results, and each further 10 is one
             *  more call; the cap here keeps one run at one call. */
            body: zSearchBody.extend({
                limit: z.number().int().min(1).max(10).describe(
                    "Results to return, up to 10 (vendor default 10).",
                ).optional(),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned at least one result",
            consumes: { credit: "default", amount: 0.001 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** An empty list is free. */
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.data.web");
            return {
                counts: {
                    RESULT: Array.isArray(found) && found.length > 0 ? 1 : 0,
                },
            };
        },
    },
});
