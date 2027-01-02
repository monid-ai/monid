import { z } from "zod";

export const zAssetQuery = z.strictObject({
    q: z.string().optional().describe(
        "Search the signer, claim generator, domain, image URL, and platform claims.",
    ),
    category: z.enum(["real", "edited"]).optional().describe(
        "Filter to one public category. Omit to search both by default.",
    ),
    domain: z.string().optional().describe("Exact source domain."),
    signer: z.string().optional().describe(
        "Substring of the recorded C2PA signer.",
    ),
    generator: z.string().optional().describe(
        "Substring of the recorded claim generator.",
    ),
    classification: z.string().optional().describe(
        "Exact recorded classification.",
    ),
    limit: z.number().int().optional().describe(
        "Page size. The source defaults to 100 and clamps to 1–1000.",
    ),
    cursor: z.string().optional().describe(
        "Opaque next_cursor from a prior page. Reuse the same filters.",
    ),
    include_excluded_ai: z.boolean().optional().describe(
        "Also include results classified as excluded AI-generated media.",
    ),
    include_diagnostics: z.boolean().optional().describe(
        "Also include diagnostic and excluded AI records. Diagnostics may lack a validated manifest.",
    ),
});
