import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_post",
    "Fetch a single post (with per-platform results) by its PostPeer postId.",
    false,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "PostPeer post ID",
        ),
    }),
);
