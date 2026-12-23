import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R10 Local Storefront Reputation",
        summary:
            "Check low-star review spikes, owner replies and optional holiday hours ($0.15/call).",
        description:
            "Use when a local store gets more bad Google Maps or Yelp reviews or customers report unexpected closures. Supply Google Maps place_id (or store_name + city) and optionally yelp_place_id or official_url + business_name + target_date. Returns low-star shifts, complaint counts, owner reply rates and optional holiday risks. $0.15/call ($0 on errors). Samples only. No guaranteed opening times or review posting.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/local-storefront-reputation.json",
        categories: ["maps"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/local-storefront-reputation",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.15 },
        },
    },
});
