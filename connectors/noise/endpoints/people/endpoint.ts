import { defineEndpoint } from "@shared/core";
import { zPeopleQueryParams } from "./schema/inputs.ts";

/** GET /v1/people — hosts and guests heard on podcasts. */
export default defineEndpoint({
    meta: {
        displayName: "Search Podcast People",
        summary: "Hosts and guests heard on podcasts, with their headline " +
            "and shows.",
        description: "Lists the hosts and guests heard on shows on Noise: " +
            "slug, name, one-line headline, photo, the shows they are " +
            "heard on with episode counts, total appearances and when they " +
            "were last heard. Filter by part of a name, a last-name letter, " +
            "a show or host or guest role; sort by most recent, most shows " +
            "or last name; page with limit and offset (total gives the " +
            "count). For one person's bio and every episode they speak in " +
            "use noise#v1/people/p/{slug}. For what someone said use " +
            "noise#v1/transcripts/search with speaker, a name from " +
            "noise#v1/transcripts/speakers (it also lists voices that have " +
            "no person here).",
    },
    request: { method: "GET", path: "/v1/people" },
    input: { schema: { queryParams: zPeopleQueryParams } },
});
