import { z } from "zod";

/**
 * AdmiralCapy/epr-register-check — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zEprRegisterCheckOutputItem = z.object({
    "register": z.any().describe(
        "The register read; null for an invalid line whose register cannot be told.",
    ).optional(),
    "country": z.any().optional(),
    "status": z.enum([
        "registered",
        "ended",
        "not_found",
        "excluded",
        "invalid",
    ]).describe(
        "The register's own state at the check's time; excluded and invalid carry no charged result.",
    ).optional(),
    "matchType": z.enum(["exact", "partial", "none"]).describe(
        "exact for an identifier, partial for a name, brand, city or postal code, none otherwise.",
    ).optional(),
    "registrationNumber": z.any().describe(
        "The LUCID number or the French IDU, as the register holds it.",
    ).optional(),
    "companyName": z.any().describe("The register's own name for the producer.")
        .optional(),
    "legalForm": z.any().describe(
        "The legal form derived from the registered name, such as GmbH, AG or SAS; null when the name carries none.",
    ).optional(),
    "city": z.any().optional(),
    "postalCode": z.any().optional(),
    "countryName": z.any().optional(),
    "registeredAt": z.any().describe("YYYY-MM-DD.").optional(),
    "endedAt": z.any().describe(
        "YYYY-MM-DD, set only when the register shows an end date.",
    ).optional(),
    "brands": z.any().describe(
        "Germany: the registered brands; [] when none; null when details were not read.",
    ).optional(),
    "packagingParticipation": z.any().optional(),
    "packagingTypes": z.any().describe(
        "The register's own wording per declared packaging type; [] for France; null when details were not read.",
    ).optional(),
    "authorisedRepresentative": z.any().optional(),
    "filiere": z.any().optional(),
    "categories": z.array(z.string()).optional(),
    "siret": z.any().optional(),
    "companyIdentifier": z.any().optional(),
    "source": z.object({
        "url": z.any().optional(),
        "registerUpdatedAt": z.any().optional(),
    }).optional(),
    "checkedAt": z.string().describe("ISO 8601 UTC timestamp of the check.")
        .optional(),
    "query": z.record(z.string(), z.any()).optional(),
    "change": z.any().describe(
        "In monitor mode: new, changed, unchanged or removed since the last run; null when monitor is off or the row is not a registration.",
    ).optional(),
    "changedFields": z.array(z.string()).describe(
        "In monitor mode, the fields that differ from the last run, in a fixed order.",
    ).optional(),
    "note": z.any().optional(),
    "error": z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zEprRegisterCheckOutput = z.array(
    zEprRegisterCheckOutputItem.or(z.record(z.string(), z.unknown())),
);
