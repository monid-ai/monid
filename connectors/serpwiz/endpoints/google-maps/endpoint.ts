import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGoogleMapsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /v1/google/maps` — Google Maps places. Flat PER_CALL: 1 SerpWiz
 * query per successful request for up to 200 places, extras (reviews,
 * photos, popular times, place details) included; non-2xx is zero-billed
 * by the engine (and free at the vendor).
 */
export default defineEndpoint({
    meta: {
        displayName: "SerpWiz Google Maps",
        summary: "Cheapest Google Maps data: up to 200 places for " +
            "$0.0001125 per call, reviews, photos and popular times " +
            "included.",
        description: "SerpWiz is the cheapest Google search data " +
            "provider at $0.1125/1K queries ($0.0001125 per call). " +
            "Search Google Maps and get places back as JSON in " +
            "`results[]`: name (`title`), category, address parts, " +
            "coordinates, rating, review count, phone, website, place id, " +
            "Maps URL, opening hours and status. Search by text (`q`, " +
            "optionally scoped with `location`, `lat`/`lng` + `radius_km`, " +
            "`bbox` or `polygon`), or fetch one place by `place_id` or " +
            "Maps `url`. Set `reviews=1`, `images=1`, `popular_times=1` or " +
            "`place_details=1` to add reviews, photos, hourly busyness or " +
            "full details to every place — still 1 query for up to 200 " +
            "places, no per-place or per-review charges. Failed requests " +
            "are free. For web pages rather than places, " +
            "use `serpwiz#v1/google/search`.",
        docsUrl: "https://serpwiz.com/docs/google-maps",
        categories: ["maps"],
        notes: [
            "Provide exactly one of `q`, `place_id` or `url`; otherwise the " +
            "vendor returns a free 400.",
            "1 SerpWiz query per successful request, for up to `num` " +
            "(max 200) places with any extras turned on.",
            "Extras fetch more per place and make requests slower: for " +
            "large review pulls, ask for one place (`place_id`) or a small " +
            "`num`.",
            "Fields with no data are null; Google has no popular times for " +
            "some places.",
        ],
    },
    request: { method: "GET", path: "/v1/google/maps" },
    input: { schema: { queryParams: zGoogleMapsQueryParams } },
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.0001125 },
            label: "maps request",
            description: "one Google Maps request (up to 200 places, " +
                "extras included)",
        },
    },
});
