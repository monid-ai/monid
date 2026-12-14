import { z } from "zod";

/**
 * AdmiralCapy/permit-leads — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zPermitLeadsOutputItem = z.object({
    "id": z.string().describe("NYC: or CHI:, stable across runs.").optional(),
    "jurisdiction": z.string().describe("NYC or CHI.").optional(),
    "city": z.string().describe("New York or Chicago.").optional(),
    "state": z.string().describe("NY or IL.").optional(),
    "permitNumber": z.any().describe("The permit number.").optional(),
    "permitType": z.any().describe("The source's own permit type.").optional(),
    "permitStatus": z.any().describe(
        "issued, signed_off, active, complete, expired, suspended, cancelled, revoked or unknown.",
    ).optional(),
    "description": z.any().describe("The work description.").optional(),
    "addressLine": z.any().describe("Street number, direction and street name.")
        .optional(),
    "borough": z.any().describe("New York City's borough; null for Chicago.")
        .optional(),
    "ward": z.any().describe("Chicago's ward; null for New York City.")
        .optional(),
    "postalCode": z.any().describe(
        "New York City's ZIP; Chicago has none in the permit table.",
    ).optional(),
    "latitude": z.any().optional(),
    "longitude": z.any().optional(),
    "estimatedCost": z.any().describe(
        "The reported job value in whole dollars.",
    ).optional(),
    "issuedAt": z.any().describe("The issue date, YYYY-MM-DD.").optional(),
    "daysSinceIssue": z.any().describe(
        "Whole days from the issue date to the run date; 0 for today, null when the source gives no date.",
    ).optional(),
    "approvedAt": z.any().describe(
        "New York City's approval date; null for Chicago.",
    ).optional(),
    "expiresAt": z.any().describe(
        "New York City's expiry date; null for Chicago.",
    ).optional(),
    "contractors": z.array(z.object({
        "trade": z.string().describe(
            "general, electrical, plumbing, fire_suppression, mechanical, masonry, elevator, sign, roofing or other.",
        ).optional(),
        "name": z.any().describe("The contractor's business name as filed.")
            .optional(),
        "licenseNumber": z.any().describe("New York City DOB licence number.")
            .optional(),
        "licenseType": z.any().describe("The licence register's type.")
            .optional(),
        "licenseStatus": z.any().describe(
            "ACTIVE, EXPIRED and the register's other states.",
        ).optional(),
        "businessAddress": z.any().optional(),
        "businessCity": z.any().optional(),
        "businessState": z.any().optional(),
        "businessZip": z.any().optional(),
        "phone": z.any().describe(
            "The contractor's business phone as the register holds it.",
        ).optional(),
    })).describe("One entry per contractor named on the permit.").optional(),
    "contractorCount": z.number().int().optional(),
    "ownerBusinessName": z.any().describe(
        "New York City's owner business name; null for Chicago.",
    ).optional(),
    "newSinceLastRun": z.boolean().describe("Not delivered before this run.")
        .optional(),
    "firstSeenAt": z.string().describe(
        "ISO 8601 time the permit was first delivered.",
    ).optional(),
    "status": z.string().describe("ok, failed, blocked or timeout.").optional(),
    "warnings": z.array(z.string()).describe(
        "Notes such as no_contractor or licence_not_found.",
    ).optional(),
    "error": z.any().describe("A short reason for a status other than ok.")
        .optional(),
    "sourceUrl": z.string().describe("The request that produced the row.")
        .optional(),
    "retrievedAt": z.string().describe("ISO 8601 time of that request.")
        .optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zPermitLeadsOutput = z.array(
    zPermitLeadsOutputItem.or(z.record(z.string(), z.unknown())),
);
