import { z } from "zod";
import { zEnrichMode } from "../../../schema/common.ts";

/**
 * POST /v2/companies/enrich body — the vendor mirror (openapi.json
 * `enrich_company`, 2026-12-15): one company, by `domain`, `linkedin_url`
 * OR a generic `url`, each a strict arm. `mode` is optional here (Village
 * defaults it to cached_first); the binding narrows and requires it.
 */
export const zCompaniesEnrichByDomain = z.object({
    domain: z.string().min(1).describe(
        "Company domain without www, e.g. example.com.",
    ),
    mode: zEnrichMode.optional(),
}).strict();

export const zCompaniesEnrichByLinkedinUrl = z.object({
    linkedin_url: z.string().min(1).describe(
        "LinkedIn company page URL, e.g. " +
            "https://www.linkedin.com/company/example.",
    ),
    mode: zEnrichMode.optional(),
}).strict();

export const zCompaniesEnrichByUrl = z.object({
    url: z.string().min(1).describe(
        "A company website or LinkedIn company page URL; Village detects " +
            "which.",
    ),
    mode: zEnrichMode.optional(),
}).strict();
