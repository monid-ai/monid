import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_google_business_search_keywords",
    "Get the search terms people used to find a connected Google Business Profile, with impression counts, over the requested number of completed months (the current month is not yet available from Google). Low-volume terms return a lower bound (isLowerBound=true) rather than an exact count. Sorted by impressions, highest first. Costs 1 credit.",
    false,
    z.strictObject({
        accountId: z.string().describe(
            "Integration ID of the connected Google Business Profile location (from list_integrations).",
        ),
        months: z.number().int().min(1).max(18).describe(
            "Number of completed months to include (default 1).",
        ).optional(),
    }),
);
