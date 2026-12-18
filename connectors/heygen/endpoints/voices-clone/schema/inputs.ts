import { z } from "zod";
import { zAssetUrl } from "../../../schema/common.ts";

/**
 * `POST /v3/models/audio/voices`, `mode: instant`
 * (CreateInstantAudioVoiceRequest).
 *
 * NOT MIRRORED: `mode` and `name`. The endpoint sends `mode: instant`
 * (`professional` needs 20 minutes of recordings and `design` builds a
 * voice from a description; both are their own increment) and names the
 * upstream voice after the run, so one caller's label never sits in the
 * HeyGen workspace every caller shares.
 */
export const zVoiceCloneBody = z.strictObject({
    audio: z.array(zAssetUrl).min(1).max(1).describe(
        'Exactly one recording of ONE speaker: [{ "type": "url", "url": ' +
            '"https://..." }]. Only the first 3 minutes are used; about a ' +
            "minute of clear speech works best. Up to 100 MB; it must " +
            "download within 30 seconds.",
    ),
    language: z.string().min(1).max(32)
        .describe(
            "Language code of the recording, e.g. en. Detected when omitted.",
        )
        .optional(),
    similarity: z.enum(["medium", "high", "extra_high", "max"])
        .describe(
            "How closely the voice follows the recording, room sound " +
                "included. Default extra_high; max is the closest.",
        )
        .optional(),
    remove_background_noise: z.boolean()
        .describe("Clean the recording before cloning. Default true.")
        .optional(),
    gender: z.enum(["male", "female"])
        .describe("Detected when omitted. Not with image.")
        .optional(),
    age: z.enum(["young", "old"])
        .describe("Detected when omitted. Not with image.")
        .optional(),
    image: zAssetUrl
        .describe(
            "A JPEG, PNG or WebP of the speaker in their setting: the voice " +
                "takes on the ambience of the background (a quiet room " +
                "stays clean, a busy street adds street sound). Not with " +
                "gender or age.",
        )
        .optional(),
});
