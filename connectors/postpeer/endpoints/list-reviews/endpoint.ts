import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_reviews",
    "List reviews on a connected Google Business Profile location, newest first. Each review includes the star rating (1-5), reviewer name, review text, and the current owner reply if one exists. Google returns up to 50 reviews per page; use nextCursor to page. Listing reviews is free.",
    false,
    z.strictObject({
        platform: z.enum(["googlebusiness"]).describe(
            "Platform the reviews live on. Only googlebusiness today.",
        ),
        accountId: z.string().describe(
            "Integration ID of the connected Google Business Profile location (from list_integrations).",
        ),
        limit: z.number().int().min(1).max(50).describe(
            "Max reviews to return (default 25).",
        ).optional(),
        after: z.string().describe(
            "Pagination cursor from a previous response.",
        ).optional(),
    }),
);
