import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zAdultos,
    zCabine,
    zIata,
    zIsoDate,
    zMoeda,
} from "../../schema/common.ts";

/** GET /v1/voos/busca — Flight search and airfare between Brazil, Argentina and worldwide (live fares) */
export default defineEndpoint({
    meta: {
        displayName:
            "Flight search and airfare between Brazil, Argentina and worldwide (live fares)",
        summary:
            "Flight search and airfare (passagens aereas, vuelos), one-way or round trip, sorted by price.",
        description:
            "Official source: Ignav live flight fare API (ignav.com), indicative search fares. Data date: observed_at, cached 20 min, fetched_at. Answers: flight search and airfare (passagens aereas, vuelos) for Brazil, Argentina and worldwide, one-way or round trip. Input: query origem, destino (IATA), data (YYYY-MM-DD, today to 360 days ahead), optional volta (not before data), adultos (1-9), cabine, moeda (BRL, ARS, USD). Output: options sorted by price with airline, times, duration, stops, segments. Example: /v1/voos/busca?origem=FLN&destino=EZE&data=2027-01-19. Price: US$0.015. Indicative, not a booking.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/voos/busca" },
    input: {
        schema: {
            queryParams: z.object({
                origem: zIata,
                destino: zIata,
                data: zIsoDate,
                volta: zIsoDate.optional(),
                adultos: zAdultos.optional(),
                cabine: zCabine.optional(),
                moeda: zMoeda.optional(),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.015 },
        },
    },
});
