import { z } from "zod";
import { zVoiceId } from "../../../schema/common.ts";

/** `DELETE /v3/models/audio/voices/{voice_id}` (deleteModelAudioVoice). */
export const zVoiceDeletePath = z.strictObject({
    voice_id: zVoiceId.describe("A voice you cloned via /voices/clone."),
});
