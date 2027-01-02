import { z } from "zod";

export const zLrsInput = z.strictObject({
    wallet_address: z.string().min(42).max(42).regex(
        new RegExp("^0x[0-9a-fA-F]{40}$"),
    ),
});
