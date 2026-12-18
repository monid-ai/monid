import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "create_comment",
    "Post a top-level comment on an Instagram Business post, Facebook Page post, LinkedIn post, YouTube video, or Twitter/X tweet, or publish a new top-level post on Threads (provide postId). To reply to an existing comment, provide commentId instead. On Twitter a comment is a reply tweet, so postId is the tweet ID and commentId is the reply tweet ID. Costs 1 credit on most platforms; Twitter costs 5 credits (50 if the text contains a link), the same as a tweet.",
    true,
    z.strictObject({
        platform: z.enum([
            "facebook",
            "instagram",
            "threads",
            "linkedin",
            "youtube",
            "twitter",
        ]).describe("Platform to operate on."),
        accountId: z.string().describe(
            "Integration ID of the connected account (from list_integrations).",
        ),
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Platform post/media ID \u2014 provide to create a top-level comment (Instagram, Facebook, LinkedIn, or a YouTube video ID) or a new Threads post.",
        ).optional(),
        commentId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Platform comment ID (or thread ID for Threads, or YouTube parent comment ID) \u2014 provide to reply to an existing comment.",
        ).optional(),
        text: z.string().min(1).describe("Comment or reply text."),
    }),
);
