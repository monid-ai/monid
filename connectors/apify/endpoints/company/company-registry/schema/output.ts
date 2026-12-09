import { z } from "zod";

/**
 * AdmiralCapy/company-registry — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-02 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zCompanyRegistryOutputItem = z.object({
    "queryIndex": z.number().int().describe(
        "1-based position of the entry in the companies input.",
    ).optional(),
    "queryCountry": z.string().describe("NO, FR or FI, as given.").optional(),
    "queryId": z.any().describe("The national number as given.").optional(),
    "queryName": z.any().describe("The name as given.").optional(),
    "country": z.any().describe(
        "The company's country, NO, FR or FI; null when nothing was found.",
    ).optional(),
    "registry": z.any().describe("The register the record came from.")
        .optional(),
    "id": z.any().describe("The organisation number or SIREN.").optional(),
    "idType": z.any().describe("organisasjonsnummer, siren or businessId.")
        .optional(),
    "name": z.any().describe("The registered company name.").optional(),
    "legalForm": z.any().describe("The legal form in words.").optional(),
    "legalFormCode": z.any().describe(
        "The register's legal-form code, such as AS or 5710.",
    ).optional(),
    "legalStatus": z.any().describe(
        "active, bankrupt, in_liquidation, ceased or unknown.",
    ).optional(),
    "foundedAt": z.any().describe(
        "The date the company was founded, YYYY-MM-DD.",
    ).optional(),
    "registeredAt": z.any().describe(
        "The date of the register entry; null for France.",
    ).optional(),
    "addressLine": z.any().describe("The street part of the business address.")
        .optional(),
    "postalCode": z.any().optional(),
    "city": z.any().optional(),
    "municipality": z.any().describe("Norway only.").optional(),
    "region": z.any().describe("France's region code.").optional(),
    "countryCode": z.any().describe("The address's country code, NO, FR or FI.")
        .optional(),
    "industryCode": z.any().describe(
        "The register's activity code, such as 06.100.",
    ).optional(),
    "industryName": z.any().describe(
        "The register's label for the code; null for France.",
    ).optional(),
    "industrySection": z.any().describe("The NACE section, A to U.").optional(),
    "industrySectionName": z.any().describe("The section's English name.")
        .optional(),
    "industryStandard": z.any().describe(
        "SN2007 for Norway, NAF for France, TOL 2008 for Finland.",
    ).optional(),
    "employees": z.any().describe("The exact employee count; Norway only.")
        .optional(),
    "employeeRange": z.any().describe(
        "France's employee band as a range, such as 200-249.",
    ).optional(),
    "companySize": z.any().describe("France's PME, ETI or GE.").optional(),
    "website": z.any().describe("Norway only.").optional(),
    "vatId": z.any().describe(
        "A valid French VAT number, such as FR89383474814; null when the row carries none.",
    ).optional(),
    "vatCheck": z.any().describe(
        "The VIES check of a French VAT number; null when checkVat is off, the row is not French, or no valid number was found.",
    ).optional(),
    "commercialUseRestricted": z.any().describe(
        "France's opposition to commercial prospecting; null for Norway.",
    ).optional(),
    "financials": z.any().describe(
        "The latest year's filed figures; null when there are none.",
    ).optional(),
    "financialHistory": z.array(z.object({
        "year": z.number().int().optional(),
        "currency": z.string().optional(),
        "revenue": z.any().optional(),
        "operatingResult": z.any().optional(),
        "netResult": z.any().optional(),
        "equity": z.any().optional(),
        "totalAssets": z.any().optional(),
        "source": z.string().optional(),
    })).describe("The filed years, latest first.").optional(),
    "matchType": z.string().describe(
        "id for a number lookup, name for a search.",
    ).optional(),
    "matchRank": z.number().int().describe(
        "1 for a number lookup, the source's order for a name search.",
    ).optional(),
    "matchTotal": z.any().describe(
        "The source's count of matches for a name search.",
    ).optional(),
    "status": z.string().describe(
        "ok, not_found, not_supported, blocked, timeout or failed.",
    ).optional(),
    "warnings": z.array(z.string()).describe(
        "Notes such as no_financials or commercial_prospecting_restricted.",
    ).optional(),
    "error": z.any().describe(
        "A short reason for a status other than ok and not_found.",
    ).optional(),
    "sourceUrl": z.any().describe("The request that produced the row's answer.")
        .optional(),
    "retrievedAt": z.string().describe(
        "ISO 8601 time of the last request for this row.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zCompanyRegistryOutput = z.array(
    zCompanyRegistryOutputItem.or(z.record(z.string(), z.unknown())),
);
