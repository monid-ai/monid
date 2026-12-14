import { z } from "zod";

/**
 * AdmiralCapy/academic-research — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~academic-research/builds/default →
 * actorDefinition.input) on 2026-12-07 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zAcademicResearchBody = z.object({
    "query": z.string().describe(
        "The question or the words to search, such as `gut microbiome and depression`. Give this, or DOIs, or a DOI to follow, and only one of the three.",
    ).optional(),
    "dois": z.array(z.string()).describe(
        "One DOI per line, such as `10.1038/s41586-023-06078-5`. Returns each paper's merged record. Use alone, without a research question.",
    ).optional(),
    "followDoi": z.string().describe(
        "Returns the paper, up to Max citations of its references and up to Max citations of the works that cite it. Use alone, without a research question.",
    ).optional(),
    "maxResults": z.number().int().min(1).max(200).describe(
        "How many papers a search returns, best match first.",
    ).optional(),
    "maxCitations": z.number().int().min(0).max(200).describe(
        "In Follow a paper: how many references and how many citing works to return, each counted separately. 0 returns the paper alone.",
    ).optional(),
    "yearFrom": z.number().int().min(0).max(2100).describe(
        "Leave 0 for any year. A year limits searches to papers published from then on.",
    ).optional(),
    "yearTo": z.number().int().min(0).max(2100).describe(
        "Leave 0 for any year. A year limits searches to papers published up to then. Searches only.",
    ).optional(),
    "minCitations": z.number().int().min(0).max(1000000).describe(
        "Keep only papers cited at least this many times. A paper whose citation count is unknown is left out when this is more than 0. Searches only.",
    ).optional(),
    "workType": z.enum(["any", "article", "review", "preprint", "book-chapter"])
        .describe(
            "Keep only works of this type. The sources' own types are normalised to these four. Searches only.",
        ).optional(),
    "openAccessOnly": z.boolean().describe(
        "Keep only papers OpenAlex knows have an open-access copy. A paper OpenAlex does not know is left out. Searches only.",
    ).optional(),
    "sortBy": z.enum(["relevance", "citations", "date"]).describe(
        "The order of a search. Searches only.",
    ).optional(),
    "includeReport": z.boolean().describe(
        "Also write a short brief to the report record: counts, years, venues, open access, the most cited papers and their key sentence, each line with its DOI. $0.05 when a brief is written.",
    ).optional(),
    "openAlexApiKey": z.string().describe(
        "A free key from openalex.org makes OpenAlex search faster and stops it being rate-limited. Without a key the search falls back to Crossref and PubMed when OpenAlex is busy.",
    ).optional(),
});
