import { z } from "zod";

/** `GET /taobao/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zTaobaoSearchQueryParams = z.object({
    query: z.string().min(1).max(200),
    page: z.number().int().min(1).max(1).optional(),
    sort: z.enum(["default", "price_asc", "price_desc"]).optional(),
    min_price: z.number().min(0).max(1000000000).optional(),
    max_price: z.number().min(0).max(1000000000).optional(),
    site: z.enum(["world", "sg", "my", "th", "jp", "ca"]).optional(),
}).strict();
