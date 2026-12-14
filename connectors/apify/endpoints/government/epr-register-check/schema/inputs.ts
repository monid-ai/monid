import { z } from "zod";

/**
 * AdmiralCapy/epr-register-check — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~epr-register-check/builds/default →
 * actorDefinition.input) on 2026-12-07, texts refreshed on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zEprRegisterCheckBody = z.object({
    "checks": z.string().describe(
        "One check per line, each a JSON object. Give a French IDU in registrationNumber (FR466444_01JRMF) or a 14-digit siret; filiere narrows the match. register is optional and is FR_REP. German checks (a DE number, register DE_LUCID, or companyName, brandName, vatNumber, taxNumber, city or postalCode)...",
    ).optional(),
    "csvChecks": z.string().describe(
        "One check per CSV row. The first row must name register, registrationNumber or siret; the register follows from the identifier when its cell is empty. maxMatches is read as a number. When both checks and csvChecks are given, the JSON lines are read.",
    ).optional(),
    "monitor": z.boolean().describe(
        "When true, the run compares each check with the saved state, returns only new, changed and removed registrations, and writes the state. A registration with no change is counted and is free.",
    ).optional(),
    "stateName": z.string().describe(
        "Which saved state to read and write. 1 to 63 letters, digits or hyphens. Use one name per supplier list to keep the states apart.",
    ).optional(),
    "includeDetails": z.boolean().describe(
        "No effect since German registrations are no longer checked. Kept so saved inputs keep working.",
    ).optional(),
    "maxItems": z.number().int().min(1).max(100).describe(
        "The most result rows to save. Every saved row is charged, so this is also the spending cap. Not-found rows count; invalid, not_supported and duplicate rows are free.",
    ).optional(),
});
