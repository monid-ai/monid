import { z } from "zod";

export const body = z.strictObject({
    "investor_name": z.string().min(2).max(100).describe(
        'Target VC firm or lead investor name to profile across Fundable, Surf portfolio and SEC Form D (e.g. "a16z", "Sequoia Capital", "Paradigm").',
    ),
    "stage": z.enum([
        "pre_seed",
        "seed",
        "series_a",
        "series_b",
        "series_c",
        "late_stage",
        "growth",
    ]).optional().describe(
        'Startup fundraising stage filter for recently closed VC fund matching (default "seed").',
    ),
    "industry": z.enum([
        "ai_ml",
        "fintech",
        "saas",
        "developer_tools",
        "cybersecurity",
        "cloud_devops",
        "data_infrastructure",
        "deep_tech",
        "biotech",
        "climate_sustainability",
        "ecommerce",
        "enterprise_software",
        "robotics_automation",
        "web3_infrastructure",
        "web3_finance",
    ]).optional().describe(
        'Vertical thesis filter for recently closed VC funds (default "ai_ml").',
    ),
    "country": z.string().min(2).max(60).describe(
        'Optional full country name for VC fund filtering (e.g. "United States", "United Kingdom", NOT ISO codes).',
    ).optional(),
    "closed_since": z.string().regex(new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"))
        .describe(
            "Optional YYYY-MM-DD floor for recently closed VC funds with fresh dry powder.",
        ).optional(),
});
