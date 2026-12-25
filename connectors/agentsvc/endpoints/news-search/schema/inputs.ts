import { z } from "zod";

/**
 * POST /api/v1/proxy/news-search body, from the published input schema
 * (https://agentsvc.io/api/v1/services/news-search). Vendor defaults
 * (limit 10, days 7, sort relevance, category general, tone any) are
 * described, not applied.
 */
export const zNewsSearchBody = z.strictObject({
    query: z.string().min(1).regex(/\S/).describe(
        "Search query, for example 'artificial intelligence' or " +
            "'Apple earnings'.",
    ),
    limit: z.number().int().min(1).max(100).optional().describe(
        "Number of articles to return, 1 to 100. Vendor default 10.",
    ),
    days: z.number().int().min(1).max(14).optional().describe(
        "How many days back to search, 1 to 14. Vendor default 7.",
    ),
    since: z.string().min(1).optional().describe(
        "Only articles published after this time, as ISO 8601 or Unix " +
            "seconds. Pass the time of your last call to get only new " +
            "articles.",
    ),
    sort: z.enum(["relevance", "date"]).optional().describe(
        "'date' returns the newest first. Vendor default 'relevance'.",
    ),
    category: z.enum([
        "general",
        "tech",
        "business",
        "science",
        "health",
        "politics",
    ]).optional().describe(
        "Topic filter. 'tech' puts Hacker News first; the others narrow " +
            "the GDELT search to that topic. Vendor default 'general'.",
    ),
    domains: z.array(z.string()).max(20).optional().describe(
        'Only these publishers, for example ["thehindu.com"]. ' +
            "Subdomains are included.",
    ),
    exclude_domains: z.array(z.string()).max(20).optional().describe(
        "Leave out these publishers.",
    ),
    tone: z.enum(["any", "positive", "negative", "neutral"]).optional()
        .describe(
            "Filter by GDELT article tone. Hacker News items have no tone " +
                "and are left out when this is set. Vendor default 'any'.",
        ),
});
