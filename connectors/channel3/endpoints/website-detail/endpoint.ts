import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zPathId } from "../../schema/common.ts";

/** GET /v1/websites/{website_id} — one retailer, by id or domain. The
 *  vendor's `country` is not mirrored: it only scopes the commission rate
 *  the provider strips. */
export default defineEndpoint({
    meta: {
        displayName: "Get Retailer",
        summary: "Get one retailer by website id or domain: name, URL, logo " +
            "and description.",
        description: "One retailer website by its Channel3 website id or its " +
            "domain. Returns the website id, name, URL, logo URL, " +
            "description and countries. Free. Suited to resolving a domain " +
            "to a website id and to showing store context next to offers.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/website-detail",
        notes: [
            "Free. `website_id` goes in pathParams and accepts a domain, e.g. " +
            '{"website_id": "nike.com"}; an unknown website answers 404.',
        ],
    },
    request: { method: "GET", path: "/v1/websites/{website_id}" },
    input: {
        schema: {
            pathParams: z.object({
                website_id: zPathId.describe(
                    "Channel3 website id (`websites[].id`) or a retailer " +
                        'domain such as "nike.com".',
                ),
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
