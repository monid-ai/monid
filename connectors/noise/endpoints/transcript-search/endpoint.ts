import { defineEndpoint } from "@shared/core";
import { zTranscriptSearchQueryParams } from "./schema/inputs.ts";

/** GET /v1/transcripts/search — search what was said on podcasts. */
export default defineEndpoint({
    meta: {
        displayName: "Search Podcast Transcripts",
        summary: "Find the moments in podcast episodes where something was " +
            "said, with speaker, timestamp, link and cite line.",
        description: "Finds moments in machine-written podcast transcripts " +
            "by words and by meaning. Each hit gives the show, the episode, " +
            "the speaker (name and host or guest role when known), the " +
            "second it starts at, the line itself, a page link that plays " +
            "from that second, and a cite line to quote. Narrow by show, " +
            "episode, speaker, role or the last N days. Returns moments, " +
            "not whole episodes: for one episode's full transcript use " +
            "noise#v1/transcripts/episodes/{id}; to find a show by name use " +
            "noise#v1/shows/lookup.",
        notes: [
            "speaker takes a name exactly as noise#v1/transcripts/speakers " +
            "lists it; that lookup also covers voices with no person page.",
        ],
    },
    request: { method: "GET", path: "/v1/transcripts/search" },
    // Noise answers 400 transcripts.query_short without q, though its spec
    // marks it optional: the binding requires it, the mirror stays faithful
    // to the spec.
    input: {
        schema: {
            queryParams: zTranscriptSearchQueryParams.required({ q: true }),
        },
    },
});
