import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVoiceCloneBody } from "./schema/inputs.ts";

/** POST /v3/models/audio/voices (instant) — Clone Voice */
export default defineEndpoint({
    meta: {
        displayName: "Clone Voice",
        summary: "Clone a voice from one recording into a reusable " +
            "voice_id. Free.",
        description: "Create a private instant voice from one recording of " +
            "one speaker, for /text-to-speech and /speech-to-speech. " +
            "Optionally steer how closely it follows the recording, or " +
            "give a photo of the speaker's setting to shape its ambience. " +
            "Returns voice_id and your name; the voice is usually ready " +
            "(ACTIVE) within about 10 seconds, which /voices/get shows. " +
            "Only your workspace can use it; free to create and to keep, " +
            "delete it with /voices/delete. Only clone voices you have " +
            "the right to use.",
        docsUrl:
            "https://developers.heygen.com/docs/voices/heygen-voice-instant-clone",
        categories: ["speech"],
        notes: [
            "Speaking with the voice before it is ACTIVE answers 409 " +
            "voice_not_ready at no charge; a recording HeyGen cannot fetch " +
            "or read ends the voice FAILED.",
            "image cannot be combined with gender or age.",
            "Cloned voices count toward a limit shared by every caller of " +
            "this endpoint; at the limit HeyGen answers " +
            "resource_limit_reached until a voice is deleted.",
        ],
    },
    endpoint: "/voices/clone",
    request: { method: "POST", path: "/v3/models/audio/voices" },
    input: {
        schema: {
            // `name` is OURS, not HeyGen's: it labels the owned resource
            // and is removed before the wire (design D5).
            body: zVoiceCloneBody.extend({
                name: z.string().min(1).max(100).describe(
                    "Your label for this voice (1-100 characters), e.g. " +
                        "'Brand narrator (English)'. Kept with the voice " +
                        "you own; HeyGen never sees it.",
                ),
            }),
            queryParams: z.strictObject({}),
        },
    },
    resources: {
        provisions: [{
            id: "heygen/voice",
            /** On the RAW 2xx body. A 2xx with no readable id is never
             *  "nothing provisioned" for a create, so it throws. */
            seed: ({ data, utils }) => {
                const voiceId = utils.json.optionalGet(
                    data.output,
                    "$.data.voice_id",
                );
                if (typeof voiceId !== "string" || voiceId === "") {
                    throw new Error(
                        "HeyGen returned success but no voice id",
                    );
                }
                const name = utils.json.str(data.input.body ?? {}, "$.name");
                return {
                    resource: "heygen/voice",
                    externalId: voiceId,
                    identifier: name,
                    data: { name },
                };
            },
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** HeyGen answers 202 with the id and prepares the voice in the
         *  background. `Idempotency-Key` is the run id, so a retried start
         *  returns the same voice instead of a second one. The upstream
         *  name `monid-<run id>` is how the voice gate tells a Monid clone
         *  from a public voice (schema/voice-gate.ts); it must keep that
         *  prefix.
         *
         *  A start that meets its own earlier attempt still being accepted
         *  answers `409 request_in_progress`. That attempt may yet create
         *  the voice, and relaying the 409 would end the run with nothing
         *  provisioned: a clone nobody owns, that counts against the limit
         *  every caller shares and that no caller can delete. So this
         *  attempt fails instead, and a retry under the same key meets the
         *  first answer (outbound-dev `emails/verify`). */
        start: async ({ data, utils }) => {
            const { name: _label, ...recording } = data.input.body;
            const res = await utils.request({
                headers: { "Idempotency-Key": data.run.runId + ":clone" },
                body: {
                    ...recording,
                    mode: "instant",
                    name: "monid-" + data.run.runId,
                },
            });
            if (
                res.status === 409 &&
                utils.json.optionalGet(res.body, "$.error.code") ===
                    "request_in_progress"
            ) {
                throw new Error(
                    "HeyGen is still accepting this run's earlier clone " +
                        "request",
                );
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
    output: {
        /** The id, and the caller's own label in place of the
         *  `monid-<run id>` the upstream voice is named. */
        fromResponse: ({ data, utils }) => ({
            voice_id: utils.json.str(data.output, "$.data.voice_id"),
            name: data.input.body.name,
        }),
    },
});
