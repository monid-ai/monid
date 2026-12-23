import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_instagram_demographics",
    "Get Instagram audience demographics (age, city, country, gender) for a connected Instagram Business account. Choose follower, engaged-audience, or reached-audience demographics. Requires a sufficient audience; Meta may delay data up to 48 hours and returns at most 45 entries per dimension. Each call costs 1 credit.",
    false,
    z.strictObject({
        accountId: z.string().describe(
            "Instagram integration ID (from list_integrations / connect tools).",
        ),
        metric: z.enum([
            "follower_demographics",
            "engaged_audience_demographics",
            "reached_audience_demographics",
        ]).describe(
            "Which audience to break down. Defaults to follower_demographics.",
        ).optional(),
        breakdown: z.string().describe(
            "Comma-separated dimensions: age, city, country, gender. Defaults to all.",
        ).optional(),
        timeframe: z.enum(["this_week", "this_month"]).describe(
            "this_week = last 7 days; this_month = last 30 days.",
        ).optional(),
    }),
);
