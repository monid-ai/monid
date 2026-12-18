import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "retry_post",
    "Retry the platform targets that FAILED on a post. Omit scheduledFor to retry immediately, or pass scheduledFor (ISO 8601) + timezone to schedule the retry. Only failed platforms are re-published; already-published platforms are never re-posted. Retried platforms cost credits (they were refunded when they failed) and are refunded again if they fail.",
    true,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "PostPeer post ID of the failed post.",
        ),
        scheduledFor: z.string().describe(
            "ISO 8601 time to schedule the retry. Omit to retry immediately.",
        ).optional(),
        timezone: z.string().describe(
            "IANA timezone for the scheduled retry (defaults to UTC).",
        ).optional(),
    }),
);
