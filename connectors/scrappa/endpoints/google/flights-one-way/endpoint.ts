import { defineEndpoint } from "@shared/core";
import { zFlightsOneWayQueryParams } from "./schema/inputs.ts";

/** GET /flights/one-way — Google Flights One-Way Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Flights One-Way Search",
        summary:
            "Search one-way flights on Google Flights with prices, airlines, stops, duration and CO2.",
        description:
            "Search Google Flights for one-way itineraries between two airports on a date and get the offers as JSON: total price and currency, airline, number of stops, total duration, the flight legs with times and aircraft, a CO2 estimate against the typical flight and a booking_token. Set passengers (adults, children, infants), cabin class, maximum stops, airline filter, time windows, maximum price and duration, baggage and sort order (top flights, cheapest, departure or arrival time). Prices are what Google shows at query time. Suited to fare comparison and travel agents. For a return trip use scrappa#flights/v2/round-trip.",
        docsUrl:
            "https://scrappa.co/docs/google-flights-api/google_flights_one_way",
        categories: ["flights"],
        notes: [
            "`origin` and `destination` are 3-letter IATA airport codes; `departure_date` is YYYY-MM-DD and must not be in the past (a past date answers 422).",
            "Airline filters go in `airlines[]` as 2-character IATA codes and repeat the key, for example `airlines[]=LH&airlines[]=BA`.",
            "`destination` must differ from `origin`, and `departure_date` must be within 329 days. `departure_time_max` must not be below `departure_time_min`, and `arrival_time_max` not below `arrival_time_min`. The vendor answers 422 otherwise.",
        ],
    },
    request: { method: "GET", path: "/flights/one-way" },
    input: {
        schema: {
            queryParams: zFlightsOneWayQueryParams,
        },
    },
});
