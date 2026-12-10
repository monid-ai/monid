import { z } from "zod";
import { zHttpUrl, zSessionId } from "../../../schema/common.ts";

/**
 * Press and Hold - the friendly input of the `POST /v1/agent` task
 * `solve_press_and_hold`. input.toRequest (endpoint.ts) assembles the
 * wire body {session_id, task, params}. Gate key is $.body.session_id,
 * which is top-level here (resolved on the pre-toRequest input).
 */
export const zPressAndHoldBody = z.object({
    session_id: zSessionId,
    url: zHttpUrl.describe(
        "Navigate here first. Omit to act on the page the session is on.",
    ).optional(),
    // hold_ms x attempts stays under the 90 s request budget (20 s x 3 =
    // 60 s): a longer run outlives the request and keeps the session's
    // drive lock, so the buyer's next call gets 409 session_busy
    hold_ms: z.number().int().min(1).max(20000).describe(
        "How long the human-style pointer hold lasts, in ms (up to " +
            "20000). Default 3200.",
    ).optional(),
    attempts: z.number().int().min(1).max(3).describe(
        "How many times to try the hold (up to 3). Default 3.",
    ).optional(),
}).strict();
