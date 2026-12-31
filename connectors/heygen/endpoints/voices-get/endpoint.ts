import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { startWithVoiceGate } from "../../schema/voice-gate.ts";
import { zVoiceGetPath } from "./schema/inputs.ts";

/** GET /v3/models/audio/voices/{voice_id} — Get Voice */
export default defineEndpoint({
    meta: {
        displayName: "Get Voice",
        summary: "Get one voice's status, language and preview by " +
            "voice_id. Free.",
        description: "Read a single voice, public or one you cloned, by " +
            "voice_id. Returns its name, mode, language, status (PENDING " +
            "while a new clone is being prepared, then ACTIVE, or FAILED " +
            "with a failure_reason) and a preview_audio_url. Use it to " +
            "wait for a new clone to become ACTIVE before /text-to-speech.",
        docsUrl:
            "https://developers.heygen.com/docs/reference/get-an-audio-voice",
        categories: ["speech"],
        notes: [
            "`voice_id` goes in pathParams.",
            "A voice_id that is neither public nor yours answers 404.",
            "For a voice you cloned, `name` is HeyGen's internal name, not " +
            "the label you gave it.",
            "preview_audio_url can expire; read the voice again instead of " +
            "storing it.",
        ],
    },
    endpoint: "/voices/get",
    request: {
        method: "GET",
        path: "/v3/models/audio/voices/{voice_id}",
    },
    input: {
        schema: {
            pathParams: zVoiceGetPath,
            queryParams: z.strictObject({}),
        },
    },
    /** Keyless: the key reads every voice of the workspace behind it, so
     *  the gate decides, and a key would refuse public voices (design D3). */
    resources: { reads: [{ id: "heygen/voice" }] },
    lifecycle: { start: startWithVoiceGate },
    usage: { model: { kind: UsageModelKind.FREE } },
});
