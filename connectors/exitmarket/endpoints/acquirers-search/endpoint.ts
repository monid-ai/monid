import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zAcquirersSearchQuery } from "./schema/inputs.ts";

/** GET /acquirers/search (free). */
export default defineEndpoint({
    meta: {
        displayName: "Find Acquirer",
        summary: "Find companies that have made acquisitions, by name.",
        description:
            "Search acquirers by part of their name and get the exact name, country, number of disclosed acquisitions, last deal date and website domain. Use the exact name returned here as the name input of Acquisition History.",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/acquirers/search" },
    input: { schema: { queryParams: zAcquirersSearchQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
