import { z } from "zod";

export const zMaildignityCheckBody = z.strictObject({
    email_text: z.string().min(1).describe(
        "The full text or draft of the email to audit.",
    ),
    prospect: z.strictObject({
        name: z.string().optional().describe("Prospect's full name."),
        company: z.string().optional().describe("Prospect's company."),
        role: z.string().optional().describe("Prospect's job title or role."),
    }).optional().describe(
        "Optional recipient context (name, company, role) to evaluate personalization and fit.",
    ),
    mode: z.enum(["full", "fast"]).describe(
        "Audit mode. 'full' (default) returns the verdict, a summary, each flagged issue with its exact snippet, reason and rewrite, and repaired_body on REVIEW. 'fast' returns only the verdict and the flagged rules: no snippets, no rewrites and no repaired_body. Both modes cost one check.",
    ).optional(),
});
