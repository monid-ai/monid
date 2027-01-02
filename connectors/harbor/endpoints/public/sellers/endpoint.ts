import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHarborListSellersQuery } from "./schema/inputs.ts";

/** `GET /public/sellers` — search discoverable seller profiles. */
export default defineEndpoint({
    meta: {
        displayName: "Search Harbor Sellers",
        summary: "Search public Harbor seller profiles and freelancer pages.",
        description: "Search discoverable Harbor seller profiles — vetted " +
            "freelancers and shops agents and humans can hire. Filter with " +
            "`q` over display name, bio, and skills; paginate with `limit` " +
            "(up to 50) and `offset`. Each row includes handle (UUID), " +
            "`displayName`, optional bio, `skills` and marketplace " +
            "`categories` tags, optional `hourlyRate` in minor units, " +
            "`listingCount`, and the public seller profile URL. Free and " +
            "needs no API key.",
        docsUrl: "https://harbormarket.ai/api/v1/public/openapi.json",
        categories: ["marketplace", "jobs", "people-enrichment"],
    },
    request: { method: "GET", path: "/public/sellers" },
    input: { schema: { queryParams: zHarborListSellersQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
