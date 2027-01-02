import { z } from "zod";

export const zPaymentSetupQueryParams = z.strictObject({
    bounty: z.string().regex(/^bt-[a-f\d]{12}$/).describe(
        "Optional board bounty id to carry into the human's payment setup link.",
    ).optional(),
});
