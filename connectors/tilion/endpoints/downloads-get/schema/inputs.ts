import { z } from "zod";
import { zSessionId } from "../../../schema/common.ts";

/** `GET /v1/session/{session_id}/downloads/{name}` path parameters. */
export const zDownloadsGetPathParams = z.object({
    session_id: zSessionId,
    name: z.string().min(1).max(1024).describe(
        "The file's name from Downloads: List (for a Playwright download, " +
            "the full playwright-downloads/<folder>/<GUID> name).",
    ),
}).strict();
