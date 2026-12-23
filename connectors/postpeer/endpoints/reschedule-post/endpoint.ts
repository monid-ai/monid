import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "reschedule_post",
    "Move a scheduled post to a new datetime. Provide a fresh ISO 8601 `scheduledFor` and `timezone`.",
    true,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Scheduled PostPeer post ID",
        ),
        scheduledFor: z.string().describe(
            "New ISO 8601 datetime (e.g. '2026-04-20T14:00:00').",
        ),
        timezone: z.string().describe(
            "IANA timezone (e.g. 'America/New_York'). Defaults to UTC.",
        ).optional(),
    }),
);
