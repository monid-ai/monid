import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVendorTrendQueryParams } from "./schema/inputs.ts";

/** GET /vendors/trend.json — a vendor's monthly new-customer counts (free). */
export default defineEndpoint({
    meta: {
        displayName: "Bloomberry Vendor Adoption Trend",
        summary: "How many companies started using a vendor, month by month.",
        description: "Monthly counts of companies that started using a " +
            "software vendor, across Bloomberry's full history for that " +
            "vendor up to 2 days ago — answers 'is Snowflake adoption " +
            "growing?' or compares two competitors' momentum. Optionally " +
            "count only companies of a given headcount band, industry, HQ " +
            "country or region. Counts only, no company rows: use " +
            "/signals/tech.json with new_only for the companies " +
            "themselves. Available for vendors Bloomberry has trend data " +
            "for. Free.",
        docsUrl: "https://docs.bloomberry.com/reference/get_vendors-trend-json",
        categories: ["technographics"],
        notes: [
            "An unknown `vendor_name` comes back as HTTP 200 with an " +
            "`error` body; the connector settles it as a 422 provider " +
            "error with zero usage.",
        ],
    },
    request: { method: "GET", path: "/vendors/trend.json" },
    input: { schema: { queryParams: zVendorTrendQueryParams } },
    usage: {
        /** FREE — trend counts draw no credits. */
        model: { kind: UsageModelKind.FREE },
    },
});
