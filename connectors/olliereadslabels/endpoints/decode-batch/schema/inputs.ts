import { z } from "zod";

export const zOllieCategory = z.enum([
    "all",
    "cosmetics",
    "food",
    "supplements",
    "cleaning",
    "laundry",
    "pet",
]);

export const zOllieBatchItem = z.object({
    id: z.string().max(128).optional().describe(
        "Optional caller-supplied SKU or item identifier.",
    ),
    name: z.string().max(256).optional().describe(
        "Optional product display name.",
    ),
    ingredients_text: z.string().min(1).max(4000).describe(
        "Comma-, semicolon-, or newline-separated ingredient list (max 4000 chars).",
    ),
    category: zOllieCategory.optional().describe(
        "Optional category filter. Defaults to 'all' on the server.",
    ),
}).strict();

export const zOllieDecodeBatchBody = z.object({
    items: z.array(zOllieBatchItem).min(1).max(25).describe(
        "Batch of 1 to 25 product ingredient lists to decode in one paid API call.",
    ),
}).strict();
