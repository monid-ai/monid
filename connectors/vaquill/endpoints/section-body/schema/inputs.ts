import { z } from "zod";

/**
 * Mirror of the `/section/{act_id}/body` query string (OpenAPI read
 * 2026-12-13). `asOf` cannot be combined with `structured` or `pinpoint`;
 * that is said in the descriptions rather than enforced (a cross-field
 * refine does not survive compilation), and the vendor's 422 bills nothing.
 */
export const zSectionBodyQueryParams = z.object({
    format: z.enum([
        "all",
        "both",
        "html",
        "markdown",
        "plain",
        "content",
        "operative",
    ]).optional().describe(
        "Which representations to return (default 'both' = html + plain, " +
            "the same text twice). 'all' adds markdown. 'content' returns " +
            "the split fields content, sourceCredit and notes; 'operative' " +
            "drops notes as well. A section that cannot be split falls " +
            "back to plain with a note. Same price.",
    ),
    layout: z.enum(["reflowed", "source"]).optional().describe(
        "Line breaks: 'reflowed' (default) joins wrapped lines, 'source' " +
            "keeps the publisher's.",
    ),
    structured: z.boolean().optional().describe(
        "Also return markdown and a subsections tree addressable by " +
            "pincite, e.g. (b)(2). Not with asOf. Same price.",
    ),
    pinpoint: z.string().min(1).max(80).optional().describe(
        "Also return one subsection on its own, e.g. '(c)(1)'. Check " +
            "pinpoint.matched before using it. Not with asOf. Same price.",
    ),
    asOf: z.iso.date().optional().describe(
        "Return the text as it stood on this date (YYYY-MM-DD). Read the " +
            "asOf block on the response: engine says which backend " +
            "answered and isBounded how far the answer can be trusted. " +
            "Historical coverage is sparse outside the CFR annual editions.",
    ),
}).strict();
