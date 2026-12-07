import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVoicesQuery } from "./schema/inputs.ts";

/** GET /v3/models/audio/voices?type=public — Public Voices */
export default defineEndpoint({
    meta: {
        displayName: "Public Voices",
        summary: "List HeyGen's public text-to-speech voices. Free.",
        description: "Page through the voices HeyGen provides to everyone, " +
            "in the order of its voice library. Each voice has a voice_id " +
            "for /text-to-speech and /speech-to-speech, a name describing " +
            "its character, its language, and a preview_audio_url to " +
            "listen to it. Voices you cloned are not listed here; read " +
            "one with /voices/get.",
        docsUrl: "https://developers.heygen.com/docs/voices/overview",
        categories: ["speech"],
        notes: [
            "preview_audio_url can expire; list again instead of storing " +
            "it.",
            "`limit` and `token` go in queryParams. When has_more is true, " +
            "pass next_token as token to get the next page.",
        ],
    },
    endpoint: "/voices",
    request: { method: "GET", path: "/v3/models/audio/voices" },
    input: {
        schema: { queryParams: zVoicesQuery },
        /** `type=public` is written last, so nothing can stand in for
         *  it. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, type: "public" },
        }),
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
