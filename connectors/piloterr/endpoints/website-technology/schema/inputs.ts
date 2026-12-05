import { z } from "zod";

/**
 * /v2/website/technology query params — mirrors the vendor OpenAPI
 * (https://docs.piloterr.com). Optionality only; strict, so an unknown key is rejected.
 */
export const zPiloterrWebsiteTechnologyQueryParams = z.strictObject({
    query: z.url({ protocol: /^https?$/ }).describe(
        "Public URL of the website, with `http://` or `https://`, for example `https://example.com`.",
    ),
    mode: z.enum(["expert", "simple"]).describe(
        "`expert` (default) returns versions, confidence scores and categories; `simple` returns the CMS, the URL statuses and a flat list of technology names.",
    ).optional(),
});
