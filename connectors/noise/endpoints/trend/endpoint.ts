import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zTrendPathParams } from "./schema/inputs.ts";

/** GET /v1/trends/{slug} — one trend. */
export default defineEndpoint({
    meta: {
        displayName: "Get Podcast Trend",
        summary: "One trend: terms, weekly counts, earliest line and how it " +
            "spread across shows.",
        description: "Returns one podcast trend: its terms, weekly counts, " +
            "the earliest line in Noise's archive and the first line of " +
            "the current surge (both verbatim, with link and cite), the " +
            "shows that picked it up after with the days between, and " +
            "recent lines. Earliest means earliest in this archive, not who " +
            "coined it. Take the slug from noise#v1/trends.",
        notes: [
            "slug goes in pathParams. An unknown trend answers 404 " +
            "trends.not_found.",
        ],
    },
    request: { method: "GET", path: "/v1/trends/{slug}" },
    input: { schema: { pathParams: zTrendPathParams, queryParams: zNoQuery } },
});
