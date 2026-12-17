import { z } from "zod";

export const zRequestsCreateBody = z.object({
    address: z.string().max(300).nullable().describe(
        "A US street address. A coordinate pair typed here is read as coordinates.",
    ).optional(),
    lat: z.number().min(13.2).max(72.0).nullable().describe(
        "Latitude, WGS84. Send with `lon`; together they win over `address`.",
    ).optional(),
    lon: z.number().min(-180.0).max(180.0).nullable().describe(
        "Longitude, WGS84.",
    ).optional(),
    question: z.string().min(1).max(2000).describe(
        "The question, in your own words.",
    ),
    notify_email: z.string().nullable().describe(
        "Where to say it is ready, if it must be built. Defaults to the API key's owner.",
    ).optional(),
    webhook_url: z.string().max(2000).nullable().describe(
        "POSTed to when it is ready.",
    ).optional(),
});
