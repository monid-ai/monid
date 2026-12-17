import { z } from "zod";

export const zPermitsChangesQueryParams = z.object({
    cursor: z.string().min(1).max(200).nullable().describe(
        "next_cursor of the previous answer, with the same area and event_type.",
    ).optional(),
    since: z.string().nullable().describe(
        "Events we recorded on or after this day (without a cursor).",
    ).optional(),
    state: z.string().regex(new RegExp("^[A-Za-z]{2}$")).nullable().describe(
        "Two-letter USPS state code.",
    ).optional(),
    county_fips: z.string().regex(new RegExp("^[0-9]{5}$")).nullable().describe(
        "5-digit county FIPS (with state).",
    ).optional(),
    authority_id: z.string().min(1).max(200).nullable().describe(
        "An issuing authority, e.g. va:county:51107.",
    ).optional(),
    event_type: z.array(
        z.enum([
            "applied",
            "issued",
            "finaled",
            "expired",
            "status_changed",
            "dates_changed",
            "valuation_changed",
        ]),
    ).nullable().describe("Only these event types (repeatable).").optional(),
    limit: z.number().int().min(1).max(500).nullable().describe(
        "Events per page (omit for the default page size).",
    ).optional(),
});
