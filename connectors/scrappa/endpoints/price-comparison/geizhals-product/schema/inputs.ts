import { z } from "zod";

/** `GET /geizhals/product` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGeizhalsProductQueryParams = z.object({
    product_id: z.number().int().min(1).describe(
        "Known Geizhals product id from product URLs such as ...-a2194110.html or a search gzhid.",
    ),
    loc: z.enum(["de", "at", "eu", "pl", "uk"]).describe(
        "Market code: de, at, eu, pl, or uk. Defaults to de.",
    ).optional(),
    lang: z.enum(["de", "en"]).describe(
        "Response language: de or en. Defaults to de.",
    ).optional(),
    offers: z.number().int().min(1).max(100).describe(
        "Maximum number of merchant offers to include (1-100). Defaults to 20.",
    ).optional(),
    merchant_details: z.boolean().describe(
        "Include merchant/shop details on offers. Defaults to true.",
    ).optional(),
    reviews: z.boolean().describe(
        "Include test reviews and review details. Defaults to true.",
    ).optional(),
    videos: z.boolean().describe("Include product videos. Defaults to true.")
        .optional(),
}).strict();
