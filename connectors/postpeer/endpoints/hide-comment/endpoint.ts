import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "hide_comment",
    "Hide or unhide a comment. On Instagram, hides a comment on a Business post. On Twitter/X, hides a reply to one of your tweets (needs the tweet.moderate.write scope, so accounts connected before it was added must reconnect; costs 2 credits). Pass hidden: true to hide, hidden: false to show. Instagram and Twitter/X only \u2014 YouTube has no reversible hide, so use delete_comment to take a comment down (permanent).",
    true,
    z.strictObject({
        platform: z.enum(["instagram", "twitter"]),
        accountId: z.string().describe(
            "Integration ID of the connected account (from list_integrations).",
        ),
        commentId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Platform comment ID to hide/unhide.",
        ),
        hidden: z.boolean().describe("true to hide, false to unhide."),
    }),
);
