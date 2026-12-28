import { z } from "zod";
import { zSessionId } from "../../../schema/common.ts";

/** `POST /v1/session/{session_id}/recording/{action}` path parameters.
 *  `status` is a separate GET route (read it there); the POST controls
 *  are start, stop, pause and resume. */
export const zRecordingPathParams = z.object({
    session_id: zSessionId,
    action: z.enum(["start", "stop", "pause", "resume"]).describe(
        "The recording control: 'start' (begin or return the running " +
            "recording; after a stop it opens a new rec_id), 'stop' " +
            "(finalize the current one), 'pause' (stop storing frames) or " +
            "'resume' (store again).",
    ),
}).strict();

/** The start control's optional body; the others take none. */
export const zRecordingBody = z.object({
    minutes: z.number().int().min(1).describe(
        "On start: minutes this session may record in all, up to the " +
            "plan's record_minutes; above it answers 422 " +
            "record_minutes_exceeds_plan.",
    ).optional(),
}).strict();
