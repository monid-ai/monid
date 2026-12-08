import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * GetYouTubeTranscript (getyoutubetranscript.com) — YouTube transcripts and
 * YouTube data for agents: caption transcripts (optionally timestamped or
 * machine-translated), a video's caption languages, video details, search,
 * a channel's uploads, a playlist's videos, and a video's comments. Seven
 * synchronous GETs on ONE host under `/api/v1`, one API key sent as
 * `x-api-key` (the vendor also accepts `Authorization: Bearer`).
 *
 * BILLING: the vendor meters one pool of credits. Every successful (2xx)
 * call draws one credit; failed calls (4xx/5xx) draw nothing
 * (https://getyoutubetranscript.com/pricing and the OpenAPI at
 * https://getyoutubetranscript.com/openapi.json, read 2026-12-08). The
 * cheapest standing published rate is $1.50 per 1,000 credits (top-ups);
 * the $/credit conversion is the broker card's, not the doc's. No response
 * body carries a meter, so there is no `consolidate`: the derived fold is
 * the bill, and `provider.test.ts` holds the seven draws as literals.
 *
 * One flat PER_CALL model of one credit, declared here and inherited by
 * all seven endpoints, so the caller is billed exactly what the vendor
 * draws: one credit for any 2xx, including an empty list page (no search
 * hits, captions turned off), and zero for any non-2xx (the engine's
 * zero-bill rule for provider errors).
 *
 * OUTPUT: every 2xx body is `{ success: true, data: {...} }`; the provider
 * unwraps `data` so the caller gets the payload itself. Error bodies are
 * `{ success: false, code, message }` and pass through as data.
 *
 * SCOPE: AI speech-to-text transcripts (`mode=generate|auto`, priced per
 * minute of video and asynchronous past ~20 s) are not exposed; nor are
 * batch, account and signup routes. See the openspec proposal.
 */
export default defineProvider({
    name: "getyoutubetranscript",
    meta: {
        displayName: "GetYouTubeTranscript",
        summary: "YouTube transcripts with timestamps, plus video details, " +
            "search, channel, playlist and comment data.",
        description: "YouTube transcripts and YouTube data for agents. " +
            "Fetch the caption transcript of any YouTube video as plain " +
            "text, or with per-line start and duration timestamps, in any " +
            "caption language the video has (creator-uploaded or YouTube " +
            "auto-generated), optionally machine-translated into another " +
            "language with timestamps kept aligned. List a video's caption " +
            "languages before fetching. Read video details (title, " +
            "description, channel, views, likes, upload date, duration, " +
            "tags), search YouTube for videos or channels, page through a " +
            "channel's full upload list (videos, shorts or streams), a " +
            "playlist's videos, and a video's top comments. Accepts video " +
            "URLs or 11-character ids, channel @handles, URLs or UC ids, " +
            "and playlist URLs or ids.",
        homepageUrl: "https://getyoutubetranscript.com",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        categories: ["youtube"],
        notes: [
            "One credit per successful call. Failed calls (no captions, " +
            "unavailable or private video, not found, invalid input) are " +
            "not charged.",
            "HTTP 429 means the vendor's per-key rate limit was hit; it is " +
            "returned as data and not charged. Wait the Retry-After " +
            "seconds, then retry.",
            "Continuation tokens are opaque and expire after 24 hours; a " +
            "400 CURSOR_EXPIRED means start again from the first page.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://getyoutubetranscript.com/api/v1" },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    usage: {
        /** THE credit system: one pool of GetYouTubeTranscript credits. */
        credits: { default: { label: "GetYouTubeTranscript credits" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
    output: {
        /** Unwrap the `{ success, data }` envelope on 2xx bodies. Runs only
         *  on success envelopes; anything without a `data` object passes
         *  through unchanged. */
        fromResponse: ({ data, utils }) => {
            const inner = utils.json.optionalGet(data.output, "$.data");
            return typeof inner === "object" && inner !== null &&
                    !Array.isArray(inner)
                ? inner
                : data.output;
        },
    },
});
