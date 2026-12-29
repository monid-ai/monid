import { z } from "zod";

/** `POST /v1/session/{session_id}/viewport` body (api/app.py set_viewport
 *  on main). The guest bounds width to 320-2560 and height to 320-1600. */
export const zViewportBody = z.object({
    width: z.number().int().min(320).max(2560).describe(
        "Viewport width in CSS pixels (320 to 2560).",
    ),
    height: z.number().int().min(320).max(1600).describe(
        "Viewport height in CSS pixels (320 to 1600).",
    ),
}).strict();
