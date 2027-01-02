import { z } from "zod";
import {
    zEnrichMode,
    zPersonLinkedinUrl,
    zPersonUrl,
} from "../../../schema/common.ts";

/**
 * POST /v2/people/enrich body — the vendor mirror (openapi.json
 * `enrich_person`, 2026-12-15): one person, by `linkedin_url` OR by a
 * generic `url`, each a strict arm so a body carrying both or neither
 * fails validation. `mode` is optional here (Village defaults it to
 * cached_first); the binding narrows and requires it.
 */
export const zPeopleEnrichByLinkedinUrl = z.object({
    linkedin_url: zPersonLinkedinUrl,
    mode: zEnrichMode.optional(),
}).strict();

export const zPeopleEnrichByUrl = z.object({
    url: zPersonUrl,
    mode: zEnrichMode.optional(),
}).strict();
