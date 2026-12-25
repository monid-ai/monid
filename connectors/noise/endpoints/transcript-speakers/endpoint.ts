import { defineEndpoint } from "@shared/core";
import { zTranscriptSpeakersQueryParams } from "./schema/inputs.ts";

/** GET /v1/transcripts/speakers — the named voices in the transcripts. */
export default defineEndpoint({
    meta: {
        displayName: "Find Podcast Speakers",
        summary: "Named voices across podcast transcripts, with their role " +
            "and how many episodes they speak in.",
        description: "Lists the named voices across Noise's podcast " +
            "transcripts: the name exactly as the transcripts print it, the " +
            "role (host, guest or other, e.g. someone heard in a clip) and " +
            "how many episodes they speak in, most-heard first. Filter by " +
            "part of a name. Use a name from here as the speaker filter of " +
            "noise#v1/transcripts/search. It covers every voice the " +
            "transcripts name, also those with no person page; for a host " +
            "or guest's bio and shows use noise#v1/people.",
        notes: [
            "The same person can appear under two names (e.g. with and " +
            "without a title); each is its own speaker filter.",
        ],
    },
    request: { method: "GET", path: "/v1/transcripts/speakers" },
    input: { schema: { queryParams: zTranscriptSpeakersQueryParams } },
});
