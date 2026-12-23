import { z } from "zod";

export const zBody = z.strictObject({
    "app_id": z.string().regex(new RegExp("^[1-9][0-9]{0,19}$", "u")).describe(
        "Numeric Apple App Store ID as a string, e.g. 570060128. Supply app_id or app_name.",
    ).optional(),
    "app_name": z.string().min(2).max(100).describe(
        'Human-readable iOS app name (e.g. "Duolingo") auto-resolved via Apple iTunes Search when app_id is omitted.',
    ).optional(),
    "country": z.string().regex(new RegExp("^[a-z]{2}$", "u")).optional()
        .describe(
            "Two-letter ISO storefront country for both stores, e.g. us or gb. Defaults to us.",
        ),
    "google_play_id": z.string().max(180).regex(
        new RegExp("^[a-zA-Z][\\w]*(?:\\.[a-zA-Z][\\w]*)+$", "u"),
    ).describe(
        "Optional matching Android package ID, e.g. com.duolingo. Omit for Apple only. Never inferred from an iOS ID.",
    ).optional(),
});
