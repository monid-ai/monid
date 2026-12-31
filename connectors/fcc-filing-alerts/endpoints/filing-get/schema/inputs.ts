import { z } from "zod";
import { zFilingId } from "../../../schema/common.ts";

/** Path parameters for GET /filings/{id}. */
export const zFilingGetPathParams = z.object({
    id: zFilingId,
}).strict();

/** Query parameters for GET /filings/{id}. */
export const zFilingGetQueryParams = z.object({
    text_offset: z.number().int().min(0).max(2_000_000).describe(
        "Character offset into stored document text. Defaults to 0.",
    ).optional(),
    text_limit: z.number().int().min(1).max(16_000).describe(
        "Characters of stored document text to return (1-16000). " +
            "Defaults to 4000.",
    ).optional(),
}).strict();
