import { z } from "zod";

/** Mirror of `StatuteSectionsRequest` (OpenAPI read 2026-12-13). */
export const zStatuteSectionsBody = z.object({
    actIds: z.array(z.string().min(1).max(200)).min(1).max(50).describe(
        "Section identifiers from a search, resolve, or divisions result " +
            "(1-50). Duplicates are collapsed and order is preserved. " +
            "Hand-assembled ids usually miss: each miss comes back in " +
            "notFound with a diagnosis in notFoundDetail. A citation such " +
            "as '42 USC 1983' also works and adds 1 credit, refunded when " +
            "it does not resolve.",
    ),
    includeBody: z.boolean().describe(
        "Return each section's full text inline on body. Adds 1 credit " +
            "for every returned section that carries text, the same 2 in " +
            "all as the body endpoint. Text past 4,000,000 characters in " +
            "one call is not returned and not charged.",
    ).optional(),
    layout: z.enum(["reflowed", "source"]).optional().describe(
        "Line breaks of the inline full text: 'reflowed' (default) joins " +
            "wrapped lines, 'source' keeps the publisher's.",
    ),
}).strict();
