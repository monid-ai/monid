import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zPersonPathParams } from "./schema/inputs.ts";

/** GET /v1/people/p/{slug} — one person heard on podcasts. */
export default defineEndpoint({
    meta: {
        displayName: "Get Podcast Person",
        summary: "One host or guest: bio with sources, links, photo, and " +
            "every episode they speak in.",
        description: "Returns one person heard on podcasts: headline, a " +
            "short bio with its sources, official links, photo with credit, " +
            "the shows they are heard on, and every episode they speak in " +
            "with a line they said. Find the slug with noise#v1/people. " +
            "This is a host or guest page, not a listener account; to " +
            "search everything a person said use " +
            "noise#v1/transcripts/search with speaker (the name as " +
            "noise#v1/transcripts/speakers lists it).",
        notes: [
            "slug goes in pathParams. An unknown slug answers 404 " +
            "people.not_found.",
        ],
    },
    request: { method: "GET", path: "/v1/people/p/{slug}" },
    input: { schema: { pathParams: zPersonPathParams, queryParams: zNoQuery } },
});
