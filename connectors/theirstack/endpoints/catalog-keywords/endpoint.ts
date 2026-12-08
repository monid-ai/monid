import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

const zKeywordType = z.enum([
    "technology",
    "software_product",
    "technology_concept",
    "operational_activity",
    "strategic_initiative",
    "metric_or_concept",
    "product_or_service_offered",
    "regulation",
    "threat_or_risk",
    "event",
    "commodity",
    "industry_vertical",
    "physical_equipment",
    "medical_research",
    "government_body",
]);

/**
 * `GET /v0/catalog/keywords` query — the mirror of TheirStack's published
 * parameters (design D25), less the deprecated `slug` and
 * `include_metadata`. `limit`'s vendor default (25) is applied at the
 * binding.
 */
const zCatalogKeywordsQuery = z.strictObject({
    q: z.string().describe(
        "General search query. Searches across keyword name, keyword " +
            "type, category, and parent category (case-insensitive). " +
            "Results where the keyword name starts with the query are " +
            "ranked first.",
    ).optional(),
    keyword_type: zKeywordType.describe(
        "Keyword type to filter by. `technology` returns technologies " +
            "only.",
    ).optional(),
    keyword_type_not: z.array(zKeywordType).describe(
        'Exclude keywords of these types. `["technology"]` returns ' +
            "buying-intent topics only.",
    ).optional(),
    name_pattern: z.string().describe(
        "Case-insensitive text to search for in the keyword name",
    ).optional(),
    slugs: z.array(z.string()).describe(
        "Keyword slugs of one or many keywords",
    ).optional(),
    category_pattern: z.string().describe(
        "Case-insensitive text to search for in the keyword category. " +
            "For example, `data` to find 'data tools'.",
    ).optional(),
    category_slug: z.string().describe("Keyword category slug").optional(),
    parent_category_slug: z.string().describe(
        "Keyword parent category slug",
    ).optional(),
    parent_category_pattern: z.string().describe(
        "Case-insensitive text to search for in the keyword parent " +
            "category name",
    ).optional(),
    starts_with: z.string().describe(
        "Filter keywords whose name starts with this string (e.g. 'A' for " +
            "glossary). Special value '__other__' selects keywords whose " +
            "name does not start with letters A-Z.",
    ).optional(),
    page: z.number().int().min(0).describe("Page number.").optional(),
    limit: z.number().int().min(1).describe(
        "Number of results per page (default 25).",
    ).optional(),
});

/**
 * `GET /v0/catalog/keywords` — the technologies and buying-intent topics
 * TheirStack tracks, searchable by name or category. FREE: it consumes
 * no credits.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Technology and Topic Slugs",
        summary:
            "Look up the slugs of technologies and buying-intent topics to filter job and company searches by. Free.",
        description: "Search the technologies and buying-intent topics " +
            "TheirStack tracks (about 42,000) by name or category, and get " +
            "the slug each job and company filter takes: send `q` " +
            '("snowflake", "kubernetes") and use the first result\'s ' +
            "`slug` in `job_technology_slug_or`, " +
            "`company_technology_slug_or` or `company_keyword_slug_or`. " +
            "`keyword_type: technology` returns technologies only. Each " +
            "keyword carries its name, slug, type, category and how many " +
            "companies and jobs mention it. Free.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Query it with a `q` and a small `limit`; the whole catalog is " +
            "tens of megabytes.",
        ],
    },
    request: { method: "GET", path: "/v0/catalog/keywords" },
    input: {
        schema: {
            queryParams: zCatalogKeywordsQuery.extend({
                limit: zCatalogKeywordsQuery.shape.limit.unwrap().default(25),
            }),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 35_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
