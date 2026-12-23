import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_follower_count",
    "Get a connected account's current follower or subscriber count. Supported platforms: facebook, instagram, linkedin (company pages only), youtube, pinterest, bluesky. `followers` is null when the platform or account type can't report it, or the count is hidden. Costs 1 credit.",
    false,
    z.strictObject({
        platform: z.enum([
            "facebook",
            "instagram",
            "linkedin",
            "youtube",
            "pinterest",
            "bluesky",
        ]).describe("Platform to read the follower count for."),
        accountId: z.string().describe(
            "Integration ID of the connected account (from list_integrations).",
        ),
    }),
);
