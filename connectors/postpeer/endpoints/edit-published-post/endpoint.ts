import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "edit_published_post",
    "Edit text on one published platform copy without replacing media. Supported: Facebook Page posts created through PostPeer, LinkedIn posts, Google Business post summaries, and eligible single X posts. Synced external posts work where the platform permits owner edits; external Facebook posts do not because Meta limits edits to the creating app. X requires Premium, has a one-hour/five-edit limit, and returns a new post ID. Pinterest requires restricted production approval and is not currently supported. Instagram and TikTok do not expose published-text editing APIs.",
    true,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "PostPeer post ID",
        ),
        platform: z.enum(["twitter", "facebook", "linkedin", "googlebusiness"]),
        accountId: z.string().describe(
            "Required when this post has multiple copies on the same platform.",
        ).optional(),
        content: z.string().min(1).describe("Replacement text"),
    }),
);
