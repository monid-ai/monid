import { z } from "zod";

/** Shared pieces of the search bodies (https://fsome.com/api-docs, 2026-12-30). */
export const zNames = (text: string, max = 20) =>
    z.array(z.string().min(1).max(200)).min(1).max(max).describe(text)
        .optional();

export const zText = (text: string, min = 2) =>
    z.string().min(min).max(200).describe(text).optional();

export const zFlag = (text: string) => z.boolean().describe(text).optional();

export const zOneOf = <const T extends readonly [string, ...string[]]>(
    text: string,
    values: T,
) => z.array(z.enum(values)).describe(text).optional();

export const zDates = (text: string) =>
    z.object({
        from: z.iso.date().optional(),
        to: z.iso.date().optional(),
    }).strict().describe(text).optional();

export const zRange = (text: string) =>
    z.object({
        min: z.number().min(0).optional(),
        max: z.number().min(0).optional(),
    }).strict().describe(text).optional();

export const zPeriod = (text: string) =>
    z.enum(["past30", "past90", "past1y", "past2y", "past5y"]).describe(text)
        .optional();

export const zPaging = {
    limit: z.number().int().min(1).max(100).describe(
        "Records per page, 1 to 100. Each record draws one credit.",
    ).default(25),
    cursor: z.string().min(1).describe(
        "next_cursor of the page before.",
    ).optional(),
};

export const zLevels = zOneOf("Seniority levels, any of them.", [
    "board",
    "c_level",
    "vp",
    "director",
    "manager",
    "staff",
]);

export const zInvestorTypes = zOneOf(
    "What kind of investor the company is, any of them (to find investors as prospects).",
    [
        "venture_capital",
        "private_equity_firm",
        "accelerator",
        "angel_group",
        "micro_vc",
        "family_investment_office",
        "corporate_venture_capital",
        "incubator",
        "investment_bank",
        "government_office",
        "hedge_fund",
        "venture_debt",
        "entrepreneurship_program",
        "fund_of_funds",
        "university_program",
        "syndicate",
        "startup_competition",
        "co_working_space",
        "secondary_purchaser",
        "pension_funds",
    ],
);

export const zInvestorStages = zOneOf(
    "Stages an investor company backs, any of them.",
    [
        "seed",
        "early_stage_venture",
        "venture",
        "late_stage_venture",
        "private_equity",
        "debt",
        "post_ipo",
        "convertible_note",
        "grant",
        "secondary_market",
        "non_equity_assistance",
        "crowdfunding",
        "initial_coin_offering",
    ],
);
