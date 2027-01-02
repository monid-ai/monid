import { z } from "zod";
import { zAmazonCountry, zCursor } from "../../../schema/common.ts";

/** `/v1/scrape` options of the `amazon/search` site tool. */
export const zAmazonSearchBody = z.object({
    query: z.string().min(1).describe(
        "What to search for.",
    ),
    country: zAmazonCountry.optional(),
    cursor: zCursor.optional(),
}).strict();
