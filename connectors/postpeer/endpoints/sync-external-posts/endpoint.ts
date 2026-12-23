import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "sync_external_posts",
    "Fetch and store up to the 50 most recent posts from one connected account. Existing PostPeer-published posts keep their original PostPeer IDs; only posts published outside PostPeer are marked external. YouTube results include visibility and can be filtered to public, private, or unlisted videos. Optionally provide a native postId or URL to locate one post in the bounded result.",
    true,
    z.strictObject({
        accountId: z.string().describe(
            "Integration ID from list_integrations.",
        ),
        url: z.string().url().describe("Native platform post URL to locate.")
            .optional(),
        postId: z.string().min(1).regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Native platform post ID to locate.",
        ).optional(),
        visibility: z.enum(["public", "private", "unlisted"]).describe(
            "Return only YouTube videos with this visibility.",
        ).optional(),
    }),
);
