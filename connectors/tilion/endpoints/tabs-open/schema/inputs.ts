import { z } from "zod";
import { zHttpUrl } from "../../../schema/common.ts";

/** `POST /v1/session/{session_id}/tabs` body (OpenTabRequest on main). */
export const zTabsOpenBody = z.object({
    url: zHttpUrl.describe(
        "Open the new tab at this URL (http or https, up to 4096 " +
            "characters; same address rules as Navigate). Omit for a blank " +
            "tab.",
    ).optional(),
}).strict();
