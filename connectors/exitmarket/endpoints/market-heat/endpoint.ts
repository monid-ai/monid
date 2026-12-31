import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zMarketHeatQuery } from "./schema/inputs.ts";

/** GET /market/heat (free). */
export default defineEndpoint({
    meta: {
        displayName: "Sector Heatmap",
        summary:
            "Acquisitions by country and GICS sector for the latest period, against the 8 periods before.",
        description:
            "Count acquisitions disclosed in Korea, the United States and Japan by GICS sector for the latest week, month, quarter, half or year, with each cell compared with its average over the 8 periods before (a multiple above 1 means the sector is being bought more than usual). Use it to see which sectors buyers are active in right now.",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/market/heat" },
    input: { schema: { queryParams: zMarketHeatQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
