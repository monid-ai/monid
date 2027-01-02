import { defineEndpoint } from "@shared/core";
import { zShowLookupQueryParams } from "./schema/inputs.ts";

/** GET /v1/shows/lookup — match a show name. */
export default defineEndpoint({
    meta: {
        displayName: "Look Up Podcast Show",
        summary: "Match a show name against Noise and the public podcast " +
            "catalog.",
        description: "Matches a show name against the shows on Noise and " +
            "the public podcast catalog, and returns the best matches with " +
            "name, author, artwork, feed URL and Apple id. A match that is " +
            "on Noise carries showId, which noise#v1/shows/{slug} and " +
            "noise#v1/discover/shows/{id}/similar take; a match without " +
            "showId is not on Noise and has no transcripts. Matches names " +
            "only: to search what was said use noise#v1/transcripts/search.",
    },
    request: { method: "GET", path: "/v1/shows/lookup" },
    input: { schema: { queryParams: zShowLookupQueryParams } },
});
