import { z } from "zod";
import { zHttpUrl } from "../../../schema/common.ts";

/**
 * `POST /v1/session/{session_id}/context` body (SessionContextRequest on
 * main). One of url or context.url is required (a cross-field rule the
 * vendor enforces with 400; stated in the endpoint notes).
 */
export const zRestoreContextBody = z.object({
    context: z.record(z.string(), z.unknown()).describe(
        "The context object from Export Auth State, or a subset. " +
            "{cookies: [...]} is the common case.",
    ),
    url: zHttpUrl.describe(
        "Navigate here after restoring, so the first request is already " +
            "authenticated. When omitted, context.url names the origin the " +
            "state belongs to; one of the two is required.",
    ).optional(),
}).strict();
