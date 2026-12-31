import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import {
    zGooglePlacesLimit,
    zGooglePlacesLimitArm,
    zGooglePlacesPageArm,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Google Places & Maps Search",
        summary:
            "Search Google Maps / Local Places by query, city or coordinates for up to 100 local business listings with ratings, addresses, phones and place IDs.",
        description:
            "Search local businesses on Google Places / Maps using a query " +
            "and optional city, latitude/longitude (with zoom) or UULE. " +
            "Returns ranked business records with names, Google Place IDs, " +
            "ratings, review counts, addresses, phone numbers, websites, " +
            "categories and coordinates. Coordinates do not add a location " +
            "surcharge on Google Places.",
        docsUrl: "https://docs.querying.ai/engines/google-places",
        categories: ["maps", "seo"],
        notes: [
            "Billing: 1 credit per page of 20 places (up to 5 pages for " +
            "limit: 100; a single explicit page costs 1 credit). location " +
            "targeting is included at no extra charge.",
            "Send either limit (1–100, default 20) or page (1–5), not both. " +
            "Send at most one of city, location or uule.",
            "Failed tasks and non-2xx responses cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/serp/google/places" },
    input: {
        schema: {
            // Page arm stays free of `limit` so explicit `page` calls never
            // carry a synthesized `limit`; omitting both materializes the
            // vendor default `limit: 20` on the limit arm (D25).
            body: z.union([
                zGooglePlacesPageArm,
                zGooglePlacesLimitArm.extend({
                    limit: zGooglePlacesLimit.default(20),
                }),
            ]),
        },
    },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "places page (20 listings)",
            description: "1 credit per page of up to 20 places",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            // JSON-Schema defaults inside anyOf arms are documented at the
            // binding above but not materialized by AJV.
            const pages = "page" in body
                ? 1
                : Math.ceil((body.limit ?? 20) / 20);
            return { counts: { PAGE: pages } };
        },
        evidence: ({ data }) => {
            const body = data.input.body;
            const pages = "page" in body
                ? 1
                : Math.ceil((body.limit ?? 20) / 20);
            return { counts: { PAGE: pages } };
        },
    },
});
