import { z } from "zod";

export const body = z.strictObject({
    "company_slug": z.string().regex(
        new RegExp("^[a-z0-9][a-z0-9-]{1,60}$", "u"),
    ).describe(
        'Company URL slug for Web3.career and Wellfound job boards (e.g. "coinbase", "uniswap", "anthropic").',
    ),
    "role_query": z.string().min(2).max(80).describe(
        'Target engineering or protocol role keyword for Built In US salary benchmarking (e.g. "Solidity Engineer", "Rust Systems Engineer").',
    ),
    "github_org": z.string().regex(new RegExp("^[A-Za-z0-9-]{1,40}$", "u"))
        .describe(
            "Optional public GitHub organization slug to cross-check live open-source repository velocity.",
        ).optional(),
    "location": z.string().min(2).max(60).describe(
        'Optional US city filter for Built In job search (e.g. "New York", "San Francisco").',
    ).optional(),
});
