import { z } from "zod";

/** `GET /maps/business-details` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zMapsBusinessDetailsQueryParams = z.object({
    business_id: z.string().regex(
        new RegExp(
            "^(0x[a-fA-F0-9]{2,}:0x[a-fA-F0-9]{2,}|ChIJ[A-Za-z0-9_-]+={0,2})$",
        ),
    ).describe(
        "Google Maps business identifier in google_id (0x...:0x...) or place_id (ChIJ...) format.",
    ),
    hl: z.string().regex(new RegExp("^[a-zA-Z]{2}(-[a-zA-Z]{2})?$")).describe(
        "Language code for results. Default: en",
    ).optional(),
    gl: z.string().regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "Country/region code for geo-filtering. Default: us",
    ).optional(),
}).strict();
