import { z } from "zod";

/**
 * brandofsacrifice/google-play-reviews-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-31 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zGooglePlayReviewsScraperOutputItem = z.object({
    "store": z.string().describe(
        "Source store (google_play or apple_app_store).",
    ).optional(),
    "appId": z.string().describe("App package or numeric ID.").optional(),
    "reviewId": z.string().describe("Unique review identifier.").optional(),
    "reviewerHash": z.string().describe("Anonymous SHA-256 hash (Zero-PII).")
        .optional(),
    "score": z.number().int().describe("Star rating (1-5).").optional(),
    "title": z.string().describe("Review title (scrubbed).").optional(),
    "content": z.string().describe("Review body text (scrubbed).").optional(),
    "thumbsUpCount": z.number().int().describe("Helpful votes count.")
        .optional(),
    "appVersion": z.any().describe("App version string.").optional(),
    "publishedAt": z.any().describe("ISO timestamp.").optional(),
    "developerReply": z.any().describe("Developer response (scrubbed).")
        .optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zGooglePlayReviewsScraperOutput = z.array(
    zGooglePlayReviewsScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
