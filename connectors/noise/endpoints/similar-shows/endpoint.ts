import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zSimilarShowsPathParams } from "./schema/inputs.ts";

/** GET /v1/discover/shows/{id}/similar — shows like this one. */
export default defineEndpoint({
    meta: {
        displayName: "Find Similar Podcast Shows",
        summary: "Shows that talk about the same things as a given show, " +
            "closest first.",
        description: "Returns the shows on Noise that talk about the same " +
            "things as a given show, closest first, each with its showId, " +
            "name and a similarity score from 0 to 1. Takes a show already " +
            "on Noise (find its id with noise#v1/shows/lookup). Compares " +
            "what the shows discuss, not their listeners; to read a show " +
            "use noise#v1/shows/{slug}.",
        notes: [
            "id goes in pathParams. An unknown show answers 404 " +
            "show.not_found.",
        ],
    },
    request: { method: "GET", path: "/v1/discover/shows/{id}/similar" },
    input: {
        schema: { pathParams: zSimilarShowsPathParams, queryParams: zNoQuery },
    },
});
