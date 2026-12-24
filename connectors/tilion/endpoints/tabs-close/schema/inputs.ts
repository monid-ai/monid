import { z } from "zod";
import { zSessionId } from "../../../schema/common.ts";

/** `DELETE /v1/session/{session_id}/tabs/{tab_id}` path parameters. */
export const zTabsClosePathParams = z.object({
    session_id: zSessionId,
    tab_id: z.string().min(1).max(256).describe(
        "The tab to close, from Tabs: List or Tabs: Open.",
    ),
}).strict();
