import { z } from "zod";

/** `GET /v2/zillow/properties/{zpid}` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zZillowGetPropertyPathParams = z.object({
    zpid: z.string().regex(new RegExp("^\\d+$")).describe(
        "Zillow property id: the digits before `_zpid` in a home's Zillow URL, or the `zpid` of a property, comparable or address suggestion. Search listings carry it as a string.",
    ),
}).strict();
