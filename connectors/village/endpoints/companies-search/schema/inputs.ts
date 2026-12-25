import { z } from "zod";
import { searchSharedFields } from "../../../schema/common.ts";

/**
 * POST /v2/companies/search body — the vendor mirror (openapi.json
 * `search_companies`, 2026-12-15). Village requires nothing here; the
 * binding in endpoint.ts requires `limit` plus a prompt or filters, and
 * closes the network inputs (scope, network_filters, list_filter, stream)
 * that would read the shared key owner's own network.
 *
 * `filters` is passed through as an object: Village validates its keys
 * server-side (400 on an unknown key or value) and its own docs are the
 * reference for them.
 */
export const zCompaniesSearchBody = z.object({
    ...searchSharedFields,
    filters: z.record(z.string(), z.any()).describe(
        "Structured filters, applied exactly (no AI). Multi-value keys take " +
            "an array. Keys include name, domain, linkedinUrl, industry, " +
            "companySize, companyType, fundingStage, country, city, " +
            "foundedAfter/Before, companyKeywords, hiring, " +
            "hiringMinOpenings, totalFundingMin/MaxUsd, " +
            "lastRoundMin/MaxUsd, lastFundingDateAfter/Before and backedBy; " +
            "most have a ...Not exclusion twin. Full list: " +
            "https://docs.village.ai/api-reference/companies/search-companies",
    ).optional(),
    mode: z.enum(["auto", "lookup", "simple", "complex"]).describe(
        "For prompt-only searches. auto (Village's default) decides. " +
            "lookup: a direct match on a named company. simple: " +
            "firmographic queries. complex: multi-step reasoning (slower). " +
            "Structured filters always run exactly.",
    ).optional(),
    scope: z.enum(["network", "global"]).describe(
        "network searches companies connected to the caller's network " +
            "first; global searches all companies.",
    ).optional(),
}).strict();
