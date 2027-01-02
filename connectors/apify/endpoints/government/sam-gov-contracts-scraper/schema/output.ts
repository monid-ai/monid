import { z } from "zod";

/**
 * brandofsacrifice/sam-gov-contracts-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-31 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zSamGovContractsScraperOutputItem = z.object({
    "source": z.string().describe("Source feed (usaspending or worldbank).")
        .optional(),
    "recordId": z.string().describe("Award ID or tender notice ID.").optional(),
    "title": z.string().describe("Contract description or tender title.")
        .optional(),
    "agencyOrCountry": z.string().describe("Awarding agency or country name.")
        .optional(),
    "recipientOrProject": z.string().describe(
        "Corporate recipient or World Bank project.",
    ).optional(),
    "amountUsd": z.any().describe("Award amount in USD when disclosed.")
        .optional(),
    "publishedDate": z.any().describe("Start or notice publication date.")
        .optional(),
    "endOrDeadlineDate": z.any().describe("Period end or bid deadline date.")
        .optional(),
    "recordUrl": z.string().describe("Public record URL.").optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zSamGovContractsScraperOutput = z.array(
    zSamGovContractsScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
