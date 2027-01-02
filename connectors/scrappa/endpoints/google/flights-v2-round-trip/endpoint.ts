import { defineEndpoint } from "@shared/core";
import { zFlightsV2RoundTripQueryParams } from "./schema/inputs.ts";

/** GET /flights/v2/round-trip — Google Flights Round-Trip Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Flights Round-Trip Search",
        summary:
            "Search round-trip flights on Google Flights with outbound and return legs, prices and CO2.",
        description:
            "Search Google Flights for round-trip itineraries between two airports for a departure and a return date. Returns the offers with total price and currency, airline, outbound and return legs with times and stops and the durations of each direction. Google prices a round trip in two steps: the first call lists outbound options with the round-trip price and a departure_token; repeat the same search with that departure_token to get the matching return flights. Same passenger, cabin, stop, airline, time, price and sort filters as the one-way search. For a single direction use scrappa#flights/one-way.",
        docsUrl:
            "https://scrappa.co/docs/google-flights-api/google_flights_round_trip",
        categories: ["flights"],
        notes: [
            "`origin` and `destination` are 3-letter IATA airport codes; `departure_date` and `return_date` are YYYY-MM-DD and must not be in the past.",
            "Two calls make a full round trip: the first answers outbound flights with a `departure_token`; send the identical parameters plus `departure_token` to receive the return flights. Each call is one credit.",
            "Airline filters go in `airlines[]` as 2-character IATA codes.",
            "`return_date` must be after `departure_date`, and both must be within 329 days. `destination` must differ from `origin`. `departure_time_max` must not be below `departure_time_min`, and `arrival_time_max` not below `arrival_time_min`. The vendor answers 422 otherwise.",
            "`include_baggage` accepts only false: a round trip does no baggage lookup.",
            "Slow: one live call took 57 seconds when measured on 2026-12-08, against about 5 seconds for the one-way search.",
        ],
    },
    request: { method: "GET", path: "/flights/v2/round-trip" },
    input: {
        schema: {
            queryParams: zFlightsV2RoundTripQueryParams,
        },
    },
});
