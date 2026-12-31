import { z } from "zod";

export const zExitPlanCreateBody = z.object({
    name: z.string().min(1).describe("Company name."),
    country: z.enum(["KR", "US", "JP"]).describe("Home country."),
    gics: z.string().regex(/^\d{8}$/).describe(
        "8-digit GICS sub-industry code.",
    ),
    description: z.string().optional().describe("What the company does."),
    founded: z.string().optional().describe("Founding year."),
    revenue_usd: z.number().optional().describe(
        "Latest annual revenue in USD.",
    ),
    revenue_growth_pct: z.number().optional().describe(
        "Revenue growth, percent.",
    ),
    operating_margin_pct: z.number().optional().describe(
        "Operating margin, percent.",
    ),
    patents: z.number().int().optional().describe("Number of patents."),
    website: z.string().optional().describe("Company website."),
}).strict();
