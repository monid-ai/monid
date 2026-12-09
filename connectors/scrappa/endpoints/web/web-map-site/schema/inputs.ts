import { z } from "zod";

/** `GET /web-scraper/map` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zWebMapSiteQueryParams = z.object({
    url: z.string().min(1).max(2048),
    limit: z.number().int().min(1).max(50000).optional(),
    search: z.string().max(200).optional(),
    include_subdomains: z.boolean().optional(),
}).strict();
