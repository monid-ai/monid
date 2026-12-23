import { z } from "zod";

export const zMarinePortfolioBody = z.object({
    currency: z.string().regex(new RegExp("^[A-Za-z]{3}$")).describe(
        "ISO 4217 code of every tiv in the book.",
    ),
    as_of: z.string().nullable().describe(
        "Day for positions without observed_on; default today (UTC).",
    ).optional(),
    vessels: z.array(z.object({
        vessel_id: z.string().min(1).max(64).describe(
            "Your key for the vessel, unique in the book.",
        ),
        tiv: z.union([z.number().min(0.0).max(1000000000000000.0), z.string()])
            .describe("Total insured value in the book's currency."),
        imo: z.number().int().min(1000000.0).max(9999999.0).nullable().describe(
            "Ship IMO number (7 digits).",
        ).optional(),
        name: z.string().max(200).nullable().optional(),
        position: z.unknown().nullable().describe(
            "Only positions the caller supplies are used (no AIS). A vessel without one is counted as position_not_supplied, never as outside.",
        ).optional(),
    })).min(1).max(10000),
    calls: z.array(z.object({
        vessel_id: z.string().min(1).max(64).describe(
            "A vessel_id from vessels.",
        ),
        unlocode: z.string().regex(new RegExp("^[A-Za-z]{2} ?[A-Za-z0-9]{3}$"))
            .describe("UN/LOCODE of the port, e.g. DJJIB."),
        arrive: z.string(),
        depart: z.string().describe("Last day in port (inclusive)."),
    })).max(100000).optional(),
});
