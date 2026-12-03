import { z } from "zod";

/**
 * AdmiralCapy/authorship-drift — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~authorship-drift/builds/default →
 * actorDefinition.input) on 2026-12-02 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zAuthorshipDriftBody = z.object({
    "referenceTexts": z.string().describe(
        "Writing samples by one writer, separated by a line holding only the separator. At least three samples, each at least 120 words. English text only. Upload files in Reference files instead if you prefer.",
    ).optional(),
    "textsToScore": z.string().describe(
        "The texts to compare with the samples, one per separator line, in the order that matters. Each row reports how far its style sits from the samples. English text only. Upload files in Text files instead if you prefer.",
    ).optional(),
    "referenceFiles": z.array(z.string()).describe(
        "Upload one plain-text file per writing sample. One file is one sample; the separator does not split a file. Files are read after the pasted samples, in upload order. At least three samples in total. English text only.",
    ).optional(),
    "textFiles": z.array(z.string()).describe(
        "Upload one plain-text file per text to compare. One file is one text; the separator does not split a file. Files are read after the pasted texts, in upload order, and that order is the timeline.",
    ).optional(),
    "separator": z.string().describe(
        "The line that splits the documents in both text areas. Change it when a document must contain this line.",
    ).optional(),
    "minWords": z.number().int().min(50).max(5000).describe(
        "A text with fewer words is too_short and free.",
    ).optional(),
    "mattrWindow": z.number().int().min(20).max(200).describe(
        "The window size for the moving average type-token ratio.",
    ).optional(),
    "includeMetrics": z.boolean().describe(
        "Put the full 109-feature metrics object in each row.",
    ).optional(),
});
