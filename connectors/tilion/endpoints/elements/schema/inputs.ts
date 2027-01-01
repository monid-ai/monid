import { z } from "zod";

/** `POST /v1/session/{session_id}/elements` body (ElementsRequest on main). */
export const zElementsBody = z.object({
    selector: z.string().min(1).max(2048).describe(
        "Restrict to elements matching this CSS selector (e.g. 'input', " +
            "'form a', '#login button'). Default: the interactive elements.",
    ).optional(),
    text: z.string().min(1).max(512).describe(
        "Keep only elements whose accessible name contains this text.",
    ).optional(),
    visible_only: z.boolean().describe(
        "Skip hidden elements. Default true (hidden duplicates are the norm).",
    ).optional(),
    limit: z.number().int().min(1).max(300).describe(
        "Rows to return (1 to 300). Default 60. matched tells you how many " +
            "passed the filters; narrow with selector or text rather than " +
            "raising the limit.",
    ).optional(),
}).strict();
