import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zTopicPathParams } from "./schema/inputs.ts";

/** GET /v1/topics/{slug} — one topic. */
export default defineEndpoint({
    meta: {
        displayName: "Get Podcast Topic",
        summary: "One topic: weekly counts, verbatim moments, landmark " +
            "episodes, voices and shows.",
        description: "Returns one podcast topic: weekly and monthly counts " +
            "(distinct shows, never raw lines), verbatim moments from this " +
            "week, this month and earlier (each with a link that plays " +
            "from that second and a cite line), landmark episodes, the " +
            "voices and shows that cover it most, and related topics. Take " +
            "the slug from noise#v1/topics. For any other question use " +
            "noise#v1/transcripts/search instead.",
        notes: [
            "slug goes in pathParams. An unknown topic answers 404 " +
            "topics.not_found.",
        ],
    },
    request: { method: "GET", path: "/v1/topics/{slug}" },
    input: { schema: { pathParams: zTopicPathParams, queryParams: zNoQuery } },
});
