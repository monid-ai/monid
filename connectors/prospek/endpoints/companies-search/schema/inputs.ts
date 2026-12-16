import { z } from "zod";
import { zFilterShape } from "../../../schema/filter.ts";

/** `POST /companies/search` body — vendor mirror (D25). */
export const zSearchBody = z.strictObject({
    ...zFilterShape,
    limit: z.number().int().min(1).max(25).describe(
        "Companies per page, 1 to 25. Billed per company returned. The " +
            "vendor defaults to 10.",
    ).optional(),
    cursor: z.string().regex(/^\d{1,5}$/).describe(
        "`nextCursor` from the previous page. Cursors past 1000 are " +
            "refused: narrow the filter instead.",
    ).optional(),
});
