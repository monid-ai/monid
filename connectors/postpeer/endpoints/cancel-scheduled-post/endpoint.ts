import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "cancel_scheduled_post",
    "Cancel a scheduled post before it goes out. Removes it from the publish queue.",
    true,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Scheduled PostPeer post ID",
        ),
    }),
);
