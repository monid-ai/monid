import { z } from "zod";
import { searchSharedFields } from "../../../schema/common.ts";

/**
 * POST /v2/people/search body — the vendor mirror (openapi.json
 * `search_people`, 2026-12-15). Village requires nothing here; the binding
 * in endpoint.ts requires `limit` plus a prompt or filters, and closes the
 * network inputs (scope, network_filters, list_filter, specific_list_data,
 * stream) that would read the shared key owner's own network.
 *
 * `filters` is passed through as an object: Village validates its 70-odd
 * keys server-side (400 on an unknown key or value) and its own docs are
 * the reference for them.
 */
export const zPeopleSearchBody = z.object({
    ...searchSharedFields,
    filters: z.record(z.string(), z.any()).describe(
        "Structured filters, applied exactly (no AI). Multi-value keys take " +
            "an array. Keys include name, linkedinUrl, position, " +
            "pastPosition, seniority, department, function, company, " +
            "pastCompany, companyDomain, companyLinkedinUrl, companySize, " +
            "companyIndustry, companyKeywords, companyFundingStage, " +
            "hiring, country, city, timezones, institution, degreeLevel, " +
            "educationMajor, yearsOfExperienceMin/Max and " +
            "lastJobChangeMonths; most have a ...Not exclusion twin. Full " +
            "list: https://docs.village.ai/api-reference/people/search-people",
    ).optional(),
    mode: z.enum(["auto", "lookup", "simple", "complex"]).describe(
        "auto classifies the prompt. lookup: a direct match on a named " +
            "person. simple: firmographic queries. complex: multi-step or " +
            "subjective queries (slower).",
    ).optional(),
    scope: z.enum(["network", "global", "specific_list"]).describe(
        "network searches the caller's connections first; global searches " +
            "everyone; specific_list needs specific_list_data.",
    ).optional(),
    specific_list_data: z.record(z.string(), z.any()).describe(
        "Required when scope is specific_list: the candidate LinkedIn " +
            "identifiers.",
    ).optional(),
}).strict();
