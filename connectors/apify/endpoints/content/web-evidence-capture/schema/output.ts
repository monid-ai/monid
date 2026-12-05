import { z } from "zod";

/**
 * AdmiralCapy/web-evidence-capture — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-05 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zWebEvidenceCaptureOutputItem = z.object({
    "url": z.string().describe("The link as the user gave it, trimmed.")
        .optional(),
    "finalUrl": z.any().describe(
        "The URL after redirects; null when the page never opened.",
    ).optional(),
    "status": z.string().describe(
        "ok, partial, blocked, captcha, robots_disallowed, timeout, dns_error or failed.",
    ).optional(),
    "httpStatus": z.any().describe(
        "The main response's status; null when no response arrived.",
    ).optional(),
    "title": z.any().describe(
        "The page title, trimmed and cut to 300 characters; null when blank.",
    ).optional(),
    "capturedAt": z.any().describe(
        "ISO 8601 UTC, the moment the page was ready to capture; null for a page never opened.",
    ).optional(),
    "finishedAt": z.string().describe(
        "ISO 8601 UTC, when the bundle was saved.",
    ).optional(),
    "durationMs": z.number().int().describe(
        "From the start of the robots check to the bundle saved.",
    ).optional(),
    "viewportWidth": z.number().int().describe("The browser width used.")
        .optional(),
    "screenshotHeight": z.any().describe(
        "The PNG's pixel height; null when there is no PNG.",
    ).optional(),
    "resourceCount": z.any().describe(
        "The entries in resources.json; null for a page never opened.",
    ).optional(),
    "captureId": z.any().describe(
        "The 12 hexadecimal characters that name the key-value records; null for a page never opened.",
    ).optional(),
    "bundleKey": z.any().describe(
        "The ZIP's record key; null when no bundle was saved.",
    ).optional(),
    "bundleUrl": z.any().describe(
        "The ZIP's signed URL; null when no bundle was saved.",
    ).optional(),
    "bundleBytes": z.any().describe(
        "The ZIP's size; null when no bundle was saved.",
    ).optional(),
    "bundleSha256": z.any().describe(
        "The ZIP's SHA-256; null when no bundle was saved.",
    ).optional(),
    "screenshotKey": z.any().describe(
        "The PNG's record key; null when no bundle was saved.",
    ).optional(),
    "screenshotUrl": z.any().describe(
        "The PNG's signed URL; null when no bundle was saved.",
    ).optional(),
    "screenshotSha256": z.any().describe(
        "The PNG's SHA-256; null when no bundle was saved.",
    ).optional(),
    "pdfKey": z.any().describe(
        "evidence.pdf's record key; null when no bundle was saved.",
    ).optional(),
    "pdfUrl": z.any().describe(
        "evidence.pdf's signed URL; null when no bundle was saved.",
    ).optional(),
    "pdfSha256": z.any().describe(
        "evidence.pdf's SHA-256; null when no bundle was saved.",
    ).optional(),
    "manifestKey": z.any().describe(
        "manifest.json's record key; null when no bundle was saved.",
    ).optional(),
    "manifestUrl": z.any().describe(
        "manifest.json's signed URL; null when no bundle was saved.",
    ).optional(),
    "manifestSha256": z.any().describe(
        "manifest.json's SHA-256; null when no bundle was saved.",
    ).optional(),
    "attestationSha256": z.any().describe(
        "The hash the timestamp covers; null when no bundle was saved.",
    ).optional(),
    "timestamp": z.any().describe(
        "authority, genTime, serialNumber, policy, tokenSha256 and verified; null when there is no token.",
    ).optional(),
    "warnings": z.array(z.string()).describe(
        "What the capture noticed, such as screenshot_truncated or timestamp_unavailable.",
    ).optional(),
    "error": z.any().describe(
        "A short reason for a blocked, failed or timed-out page.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zWebEvidenceCaptureOutput = z.array(
    zWebEvidenceCaptureOutputItem.or(z.record(z.string(), z.unknown())),
);
