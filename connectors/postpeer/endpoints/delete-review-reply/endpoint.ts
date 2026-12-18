import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "delete_review_reply",
    "Delete the business owner reply from a Google Business Profile review. Pass the review id from list_reviews. Deleting a reply is free.",
    true,
    z.strictObject({
        platform: z.enum(["googlebusiness"]).describe(
            "Platform the reviews live on. Only googlebusiness today.",
        ),
        accountId: z.string().describe(
            "Integration ID of the connected Google Business Profile location (from list_integrations).",
        ),
        reviewId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "The review ID whose reply to delete.",
        ),
    }),
);
