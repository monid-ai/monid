import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_comments",
    "List comments (and first-level replies) on a Facebook Page post, Instagram Business post, Threads post, LinkedIn post, YouTube video, or Twitter/X tweet. For YouTube, pass the video ID as postId; for Twitter, pass the tweet ID as postId (replies are found via recent search, which covers the last ~7 days). Requires the relevant permissions: pages_read_user_content (Facebook), instagram_business_manage_comments (Instagram), threads_manage_replies (Threads), Community Management social-feed scopes (LinkedIn), youtube.force-ssl (YouTube), tweet.read (Twitter). Listing Twitter replies costs 1 credit; other platforms list for free.",
    false,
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
            "Platform post ID to fetch comments for.",
        ),
        limit: z.number().int().min(1).max(100).describe(
            "Max comments to return (default 25).",
        ).optional(),
        after: z.string().describe(
            "Pagination cursor from a previous response.",
        ).optional(),
    }),
);
