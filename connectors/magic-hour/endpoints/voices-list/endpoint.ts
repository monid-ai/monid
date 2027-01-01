import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour List voices",
        summary: "List voices",
        description:
            "List text-to-speech voices. Pass a voice ID as style.voice_name. For the next page, pass next_cursor as cursor.",
        docsUrl: "https://docs.magichour.ai/api-reference/overview",
        categories: ["speech"],
    },
    endpoint: "/v1/voices",
    request: { method: "GET", path: "/v1/voices" },
    input: {
        schema: {
            queryParams: z.object({
                limit: z.number().int().min(1).max(100).optional(),
                cursor: z.string().min(1).optional(),
            }).strict(),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
