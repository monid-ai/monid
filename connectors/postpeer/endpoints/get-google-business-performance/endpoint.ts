import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_google_business_performance",
    "Get location-level performance for a connected Google Business Profile over a trailing window: website clicks, call clicks, direction requests, messages, bookings, and profile impressions split by Search/Maps and desktop/mobile. `metrics` keeps the unified shape (impressions total + clicks); `breakdown` has every metric; pass daily=true for a per-day time series. Google deprecated per-post Google Business analytics in 2024, so only location-level metrics are available. Costs 1 credit.",
    false,
    z.strictObject({
        accountId: z.string().describe(
            "Integration ID of the connected Google Business Profile location (from list_integrations).",
        ),
        days: z.number().int().min(1).max(540).describe(
            "Trailing window in days (default 28).",
        ).optional(),
        daily: z.boolean().describe(
            "Include a per-day time series in `daily` (default false).",
        ).optional(),
    }),
);
