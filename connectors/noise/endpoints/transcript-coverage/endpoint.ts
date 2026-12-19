import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/transcripts/summary — how much is transcribed. */
export default defineEndpoint({
    meta: {
        displayName: "Get Transcript Coverage",
        summary: "How much Noise has transcribed: episodes, lines and " +
            "episodes per show.",
        description: "Returns how much Noise has transcribed right now: " +
            "episodes, transcript lines and searchable lines in total, and " +
            "the episodes transcribed per show. Use it to see which shows " +
            "noise#v1/transcripts/search can reach before searching. It " +
            "gives counts, not content: for a show and its episodes use " +
            "noise#v1/shows/{slug}.",
    },
    request: { method: "GET", path: "/v1/transcripts/summary" },
    input: { schema: { queryParams: zNoQuery } },
});
