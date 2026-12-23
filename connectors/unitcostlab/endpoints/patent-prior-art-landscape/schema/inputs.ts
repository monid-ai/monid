import { z } from "zod";

export const zBody = z.strictObject({
    "query": z.string().min(2).max(160).regex(
        new RegExp("[\\p{L}\\p{N}]{2}", "u"),
    ).describe(
        "Invention keywords or one patent publication number including kind code, e.g. wireless charging or US11303135B2.",
    ),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).describe(
        "Optional two-letter patent office code, e.g. US, EP or WO. Filters patent hits only.",
    ).optional(),
    "cutoff_date": z.string().regex(new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"))
        .describe(
            "Optional prior-art cutoff date (YYYY-MM-DD). Excludes patents and academic papers published after this date.",
        ).optional(),
});
