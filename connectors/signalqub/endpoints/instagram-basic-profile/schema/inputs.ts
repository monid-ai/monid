import { z } from "zod";
import { cacheAge } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    userId: z.string().regex(/^[1-9][0-9]*$/).describe(
        "Numeric Instagram account ID as a string.",
    ),
    cache_max_age: cacheAge,
});
