import { z } from "zod";

export const zParcelByIdPathParams = z.object({
    parcel_id: z.string().min(1).describe(
        "`<county_fips>:<apn>`, URL-encoded.",
    ),
});

export const zParcelByIdQueryParams = z.object({
    fields: z.string().nullable().describe(
        "Comma-separated field names, group names or plain words. Leave out for the parcel group.",
    ).optional(),
});
