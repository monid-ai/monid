import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zVideoRef } from "../../schema/common.ts";

/** GET /transcript/languages — the caption tracks a video offers. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Caption Languages",
        summary: "List the caption languages a YouTube video offers, " +
            "creator-uploaded and auto-generated.",
        description: "The caption languages one YouTube video offers, one " +
            "entry per language and caption type: language_code, the " +
            "language name, and caption_type ('manual' for " +
            "creator-uploaded, 'auto' for YouTube speech recognition), plus " +
            "default_language_code, the track " +
            "getyoutubetranscript#transcript returns when no language is " +
            "given. Use it to pick a language before fetching a " +
            "transcript. A video with captions turned off returns an empty " +
            "list.",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        notes: [
            "One credit per successful call, including an empty list " +
            "(captions off). A private, removed or unavailable video " +
            "answers 404 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/transcript/languages" },
    input: { schema: { queryParams: z.object({ v: zVideoRef }).strict() } },
});
