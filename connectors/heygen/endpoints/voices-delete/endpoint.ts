import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVoiceDeletePath } from "./schema/inputs.ts";

/** DELETE /v3/models/audio/voices/{voice_id} — Delete Cloned Voice */
export default defineEndpoint({
    meta: {
        displayName: "Delete Cloned Voice",
        summary: "Delete a voice you cloned so it can no longer be used. " +
            "Free.",
        description: "Delete one of your cloned voices. Pass the voice_id " +
            "returned by /voices/clone. The voice is released from your " +
            "workspace and removed at HeyGen, after which /text-to-speech " +
            "and /speech-to-speech stop accepting its voice_id. A public " +
            "voice, or one you do not own, answers 404.",
        docsUrl:
            "https://developers.heygen.com/docs/reference/delete-an-audio-voice",
        categories: ["speech"],
        notes: ["`voice_id` goes in pathParams."],
    },
    endpoint: "/voices/delete",
    /** The real upstream route, for documentation. The start below never
     *  calls it: the resource def's `lifecycle.release` does. */
    request: {
        method: "DELETE",
        path: "/v3/models/audio/voices/{voice_id}",
    },
    input: {
        schema: {
            pathParams: zVoiceDeletePath,
            queryParams: z.strictObject({}),
        },
    },
    /** Keyed: only an owned voice can be deleted, so the engine's pre-gate
     *  is the whole check, and a success settle marks it released. */
    resources: {
        releases: [{ id: "heygen/voice", key: "$.pathParams.voice_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** LOCAL acknowledgement: the delete itself is the settle mark's
         *  job, run once by the host through the resource def. */
        // deno-lint-ignore require-await
        start: async ({ data }) => ({
            kind: "COMPLETED",
            httpStatus: 200,
            output: {
                voice_id: (data.input.pathParams as Record<string, string>)
                    .voice_id,
                status: "release_scheduled",
                note: "The voice is released from your workspace and is " +
                    "being deleted at HeyGen.",
            },
        }),
    },
});
