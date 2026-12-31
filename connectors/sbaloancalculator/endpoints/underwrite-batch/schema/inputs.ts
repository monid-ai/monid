import { z } from "zod";

export const zSba7aScenario = z.object({
    id: z.string().max(128).optional().describe(
        "Optional caller-supplied scenario identifier.",
    ),
    label: z.string().max(256).optional().describe(
        "Optional human-readable scenario label.",
    ),
    program: z.literal("7a").describe("SBA 7(a) loan program."),
    loan_amount_usd: z.number().min(5000).max(5000000).describe(
        "Requested SBA 7(a) loan principal in USD ($5,000 to $5,000,000).",
    ),
    term_years: z.number().min(1).max(25).describe(
        "Amortization term in years (1 to 25).",
    ),
    interest_rate_pct: z.number().min(0).max(25).optional().describe(
        "Optional annual interest rate percentage. Defaults to SOP 50 10 8.1 Prime + max spread.",
    ),
    annual_ebitda_usd: z.number().min(0).optional().describe(
        "Optional annual EBITDA / cash flow available for debt service in USD for DSCR calculation.",
    ),
    finance_fee: z.boolean().optional().describe(
        "Whether to finance the upfront SBA guarantee fee into the loan principal (server default true).",
    ),
    waiver_category: z.enum([
        "none",
        "manufacturing_rural_food",
        "veteran_express",
    ]).optional().describe(
        "Optional FY 2027 Notice 5000-881797 guarantee fee waiver category (server default 'none').",
    ),
}).strict();

export const zSba504Scenario = z.object({
    id: z.string().max(128).optional().describe(
        "Optional caller-supplied scenario identifier.",
    ),
    label: z.string().max(256).optional().describe(
        "Optional human-readable scenario label.",
    ),
    program: z.literal("504").describe("SBA 504 CDC debenture loan program."),
    project_cost_usd: z.number().min(50000).max(50000000).describe(
        "Total SBA 504 eligible project cost in USD ($50,000 to $50,000,000).",
    ),
    cdc_term_years: z.union([z.literal(10), z.literal(20), z.literal(25)])
        .describe(
            "CDC second-mortgage debenture term in years (10, 20, or 25).",
        ),
    bank_rate_pct: z.number().min(0).max(25).optional().describe(
        "First-mortgage bank rate percentage (server default 7.5).",
    ),
    bank_term_years: z.number().int().min(5).max(30).optional().describe(
        "First-mortgage bank amortization term in years (5 to 30, server default 25).",
    ),
    equity_pct: z.number().min(10).max(20).optional().describe(
        "Borrower equity injection percentage (10 to 20, server default 10).",
    ),
    annual_ebitda_usd: z.number().min(0).optional().describe(
        "Optional annual EBITDA / cash flow available for debt service in USD for DSCR calculation.",
    ),
}).strict();

export const zSbaUnderwriteBatchBody = z.object({
    scenarios: z.array(z.union([zSba7aScenario, zSba504Scenario]))
        .min(1)
        .max(25)
        .describe(
            "Batch of 1 to 25 SBA 7(a) or SBA 504 loan scenarios to underwrite in one paid API call.",
        ),
}).strict();
