import { z } from "zod";

/**
 * Opaque filing identifier from search `filings[].id`, such as
 * `ecfs:105142891002` or `ast:icfs:SAT-STA-20260605-00230`.
 */
const zFilingId = z.string().min(1).max(200).describe(
    "Filing id from search results. Example: ecfs:105142891002.",
);

export const zFilingGetPathParams = z.object({
    id: zFilingId,
}).strict();

export const zFilingGetQueryParams = z.object({
    text_offset: z.number().int().min(0).max(2_000_000).describe(
        "Character offset into stored document text. Defaults to 0.",
    ).optional(),
    text_limit: z.number().int().min(1).max(16_000).describe(
        "Characters of stored document text to return (1-16000). " +
            "Defaults to 4000.",
    ).optional(),
}).strict();
