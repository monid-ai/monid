import { z } from "zod";

/** GET /resolve query params: one phone number in E.164 form. */
export const zOdileResolveQueryParams = z.object({
    number: z.string().regex(/^\+[1-9]\d{6,14}$/).describe(
        "The business phone number in E.164 form: a plus sign, the country " +
            "code and the number, no spaces. Example: +15613752995.",
    ),
}).strict();
