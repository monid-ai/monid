import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "reply_to_review",
    "Post the business owner reply to a Google Business Profile review. A review has a single owner reply, so replying again overwrites the previous one. Pass the review id from list_reviews. Costs 1 credit.",
    true,
    z.strictObject({
        platform: z.enum(["googlebusiness"]).describe(
            "Platform the reviews live on. Only googlebusiness today.",
        ),
        accountId: z.string().describe(
            "Integration ID of the connected Google Business Profile location (from list_integrations).",
        ),
        reviewId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "The review ID to reply to (from list_reviews).",
        ),
        text: z.string().min(1).describe("The owner reply text."),
    }),
);
