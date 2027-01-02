import { z } from "zod";
import { zPersonLinkedinUrl, zPersonUrl } from "../../../schema/common.ts";

/**
 * POST /v2/people/enrich/emails body — the vendor mirror (openapi.json
 * `enrich_person_email`, 2026-12-15): one person, by `linkedin_url` OR a
 * generic `url`, each a strict arm. The binding omits `search_deeper`
 * and `toRequest` pins it to true.
 */
const searchDeeper = z.boolean().describe(
    "Skip the caller's own synced contacts and ask the provider even when " +
        "Village already holds an address. Billed when it returns one.",
);

export const zEmailsByLinkedinUrl = z.object({
    linkedin_url: zPersonLinkedinUrl,
    search_deeper: searchDeeper.optional(),
}).strict();

export const zEmailsByUrl = z.object({
    url: zPersonUrl,
    search_deeper: searchDeeper.optional(),
}).strict();
