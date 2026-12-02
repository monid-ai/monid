import { z } from "zod";
import { zVoiceId } from "../../../schema/common.ts";

/** `GET /v3/models/audio/voices/{voice_id}` (getModelAudioVoice). */
export const zVoiceGetPath = z.strictObject({
    voice_id: zVoiceId.describe(
        "A public voice id (from /voices) or one you cloned via " +
            "/voices/clone.",
    ),
});
