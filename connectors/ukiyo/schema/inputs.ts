import { z } from "zod";
export const purchaseId = z.strictObject({
    id: z.string().regex(/^[0-9a-f]{64}$/),
});
