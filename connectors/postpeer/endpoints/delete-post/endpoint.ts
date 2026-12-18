import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "delete_post",
    "Delete a post by its PostPeer postId. By default this only deletes the PostPeer record. Set deleteFromPlatforms=true to also delete supported published platform posts; successful platform deletions cost 1 credit each. Unsupported platforms are skipped for free. Scheduled posts must be canceled with cancel_scheduled_post.",
    true,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "PostPeer post ID",
        ),
        deleteFromPlatforms: z.boolean().describe(
            "Also delete supported published platform posts. Costs 1 credit per successful platform deletion.",
        ).optional(),
    }),
);
