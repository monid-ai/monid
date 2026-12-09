import { z } from "zod";

/** `GET /amazon/product/{asin}` path parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zAmazonProductPathParams = z.object({
    asin: z.string().regex(new RegExp("^\\s*[A-Za-z0-9]{10}\\s*$")).describe(
        "Required. The 10-character ASIN, letters and digits.",
    ),
}).strict();

/** `GET /amazon/product/{asin}` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zAmazonProductQueryParams = z.object({
    domain: z.enum(["US", "DE"]).optional(),
}).strict();
