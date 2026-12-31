import { z } from "zod";

export const zLrsInput = z.strictObject({
    domain: z.string().min(4).max(253).regex(
        new RegExp(
            "^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\\.)+[A-Za-z](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$",
        ),
    ),
    previous_fingerprint: z.string().regex(new RegExp("^[0-9a-f]{64}$"))
        .nullable().optional(),
});
