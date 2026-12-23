import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "delete_comment",
    "Delete a comment on a Facebook Page post, Instagram Business post, LinkedIn post, YouTube video, or Twitter/X tweet. On Twitter this deletes your own reply tweet (costs 3 credits). On YouTube this removes the comment: your channel's own comments are deleted, and a comment written by someone else on a video your channel owns is rejected (taken down permanently), since YouTube forbids deleting another user's comment. Not supported on Threads.",
    true,
    z.strictObject({
        platform: z.enum([
            "facebook",
            "instagram",
            "linkedin",
            "youtube",
            "twitter",
        ]).describe(
            "Platform (facebook, instagram, linkedin, youtube, or twitter).",
        ),
        accountId: z.string().describe(
            "Integration ID of the connected account (from list_integrations).",
        ),
        commentId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Platform comment ID to delete.",
        ),
    }),
);
