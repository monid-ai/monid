import { defineEndpoint } from "@shared/core";
import {
    zTranscriptPathParams,
    zTranscriptQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/transcripts/episodes/{id} — one episode's transcript. */
export default defineEndpoint({
    meta: {
        displayName: "Get Episode Transcript",
        summary: "One episode's machine-written transcript: speakers, timed " +
            "lines, and its summary, chapters and quotes.",
        description: "Returns the full machine-written transcript of one " +
            "podcast episode: its speakers (name, host or guest role, and " +
            "how sure the name is), timed lines, a page link and a cite " +
            "line. Called without limit, or with index 1, it also returns " +
            "what Noise drew from the transcript: summary, key takeaways, " +
            "chapters, people and things mentioned, quotes and sponsor " +
            "reads. Page long " +
            "transcripts with from and limit. status is done, coming (not " +
            "transcribed yet) or unavailable. To find where something was " +
            "said across episodes use noise#v1/transcripts/search; for show " +
            "notes, guests and audio use noise#v1/episodes/{id}.",
        notes: [
            "id goes in pathParams; from, limit and index go in queryParams.",
            "An unknown or not yet transcribed episode answers 200 with " +
            "status coming and no lines, not 404.",
            "Summary, takeaways, chapters, quotes and sponsor reads come " +
            "with the whole transcript (limit left out) or with index 1. " +
            "For the summary alone send limit 1 and index 1 (tens of KB, " +
            "not the whole transcript's several hundred).",
            "A whole transcript can run past a thousand lines; page with " +
            "limit and from when only lines are needed (total gives the " +
            "line count).",
        ],
    },
    request: { method: "GET", path: "/v1/transcripts/episodes/{id}" },
    input: {
        schema: {
            pathParams: zTranscriptPathParams,
            queryParams: zTranscriptQueryParams,
        },
    },
});
