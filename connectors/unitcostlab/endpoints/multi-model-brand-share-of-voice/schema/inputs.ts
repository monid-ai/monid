import { z } from "zod";

export const zBody = z.strictObject({
    "prompt": z.string().min(5).max(300).describe(
        'Commercial buyer-intent question to test across 4 AI answer engines (e.g. "best warehouse WMS for mid-market 3PL").',
    ),
    "brand": z.string().min(2).max(80).describe(
        'Target brand name to measure Share-of-Voice in AI answers (e.g. "ShipBob").',
    ),
    "brand_domain": z.string().regex(
        new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"),
    ).describe(
        'Target brand root domain to verify citation URLs across engines (e.g. "shipbob.com").',
    ),
    "competitors": z.array(z.string().min(2).max(60)).max(4).optional()
        .describe(
            "Optional list of up to 4 competitor brand names to benchmark AI answer share-of-voice against.",
        ),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).optional()
        .describe(
            'Uppercase ISO-3166 alpha-2 country code for logged-out consumer AI queries (default "US").',
        ),
    "include_google_aio": z.literal(true).optional().describe(
        "Omit or pass true. Google AI Overview supplies the second independent provider required for this comparison.",
    ),
    "previous_report_id": z.string().min(6).max(64).describe(
        "Optional prior R27 report_id to measure share-of-voice and citation deltas across AI engines.",
    ).optional(),
    "compare_previous": z.boolean().describe(
        "When true, automatically compares against the latest cached R27 snapshot for this brand and prompt.",
    ).optional(),
});
