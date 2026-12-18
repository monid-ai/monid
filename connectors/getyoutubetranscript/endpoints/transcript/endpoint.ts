import { defineEndpoint } from "@shared/core";
import { zTranscriptQueryParams } from "./schema/inputs.ts";

/**
 * GET /transcript — the caption transcript of one video. Usage falls back
 * to the provider's flat one credit; a 404 (no captions, unavailable
 * video) is zero-billed data.
 */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video Transcript",
        summary: "Get a YouTube video's caption transcript, as plain text " +
            "or with timestamps, optionally translated.",
        description: "The full caption transcript of one YouTube video, " +
            "plus its title, channel name and URL, thumbnail and word " +
            "count. Plain text by default; set timestamps=true to also get " +
            "'segments', one {start, duration, text} per caption line in " +
            "seconds, for quoting or linking a moment. Pick any caption " +
            "language the video has with 'language' (list them first with " +
            "getyoutubetranscript#transcript/languages), or set 'translate' " +
            "to machine-translate the transcript into another language with " +
            "timestamps kept aligned. The output says which track came back " +
            "(language_code, which can differ from the one requested), " +
            "whether it is creator-uploaded ('manual') or YouTube " +
            "speech recognition ('auto'), and when it was fetched. Works " +
            "only for videos that have captions: this endpoint does not " +
            "generate AI speech-to-text transcripts for videos without " +
            "captions. For a video's metadata without the text use " +
            "getyoutubetranscript#video.",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        notes: [
            "A video with no captions, or one that is private, removed or " +
            "unavailable, answers 404 and is not charged.",
            "translate cannot be combined with an AI transcript mode; AI " +
            "modes are not exposed on this endpoint.",
        ],
    },
    request: { method: "GET", path: "/transcript" },
    input: { schema: { queryParams: zTranscriptQueryParams } },
});
