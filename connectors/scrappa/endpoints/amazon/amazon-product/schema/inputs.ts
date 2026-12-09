import { z } from "zod";

/** `GET /amazon/product/{asin}` path parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zAmazonProductPathParams = z.object({
    asin: z.string().min(1),
}).strict();

/** `GET /amazon/product/{asin}` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zAmazonProductQueryParams = z.object({
    domain: z.enum(["US", "DE"]).optional(),
}).strict();
