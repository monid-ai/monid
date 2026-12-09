import { z } from "zod";

/** `GET /google/shopping` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGoogleShoppingQueryParams = z.object({
    q: z.string().min(1).max(500).describe("Product search query."),
    gl: z.string().min(2).max(2).regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "Two-letter country code. Default: us.",
    ).optional(),
    hl: z.string().min(2).max(2).regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "Two-letter interface language. Default: en.",
    ).optional(),
    location: z.string().min(1).max(63).describe(
        "Location name encoded as a best-effort canonical UULE. Cannot be used with uule; provide uule directly for exact targeting.",
    ).optional(),
    uule: z.string().min(1).max(500).describe(
        "Encoded Google location. Cannot be used with location.",
    ).optional(),
    start: z.number().int().min(0).max(990).describe(
        "Zero-based pagination offset. Default: 0.",
    ).optional(),
    device: z.enum(["desktop", "mobile", "tablet"]).describe(
        "desktop, mobile, or tablet. Default: desktop.",
    ).optional(),
    small_business: z.boolean().describe(
        "Only return small-business results. Cannot be used with shoprs.",
    ).optional(),
    shoprs: z.string().min(1).max(2000).describe(
        "Opaque Google Shopping filter token. Cannot be used with small_business.",
    ).optional(),
}).strict();
