import { z } from "zod";

/** `GET /v1/linkedin/profile` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zLinkedinGetProfileQueryParams = z.object({
    url: z.string().describe(
        "A LinkedIn profile URL, `https://www.linkedin.com/in/<username>/`, on www, a country subdomain (`uk.linkedin.com`) or the bare host, with or without `https://`. Query strings and trailing path segments are ignored.",
    ),
}).strict();
