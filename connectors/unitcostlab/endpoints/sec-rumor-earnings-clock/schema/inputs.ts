import { z } from "zod";

// Companion input to POST /v1/monitors/preview. Product is fixed at the binding.
export const zSnapshot = z.strictObject({
    ciks: z.array(z.string().regex(/^(?!0+$)\d{1,10}$/u)).min(1).max(32)
        .describe("Issuer or peer group to monitor."),
    time_zone: z.string().max(64),
    freshness_hours: z.number().int().min(1).max(168).optional(),
    samples: z.array(z.strictObject({
        observed_at: z.iso.datetime({ offset: true }).max(40),
        coverage_complete: z.boolean().describe(
            "False for truncated or missing source coverage.",
        ).optional(),
        news: z.array(z.strictObject({
            cik: z.string().regex(/^(?!0+$)\d{1,10}$/u),
            subject: z.union([
                z.strictObject({
                    event_id: z.string().regex(/^[A-Za-z0-9._-]{1,48}$/u),
                    event_date: z.iso.date(),
                }),
                z.strictObject({
                    fiscal_quarter: z.union([
                        z.string().regex(/^\d{4}-Q[1-4]$/u),
                        z.null(),
                    ]).describe(
                        "Issuer fiscal year and quarter, or null if unknown.",
                    ),
                }),
            ]),
            article_id: z.string().regex(/^[A-Za-z0-9._-]{1,48}$/u),
            origin_id: z.string().regex(/^[A-Za-z0-9._-]{1,48}$/u).describe(
                "ID of the original article, shared by all syndicated copies.",
            ),
            published_at: z.union([
                z.iso.datetime({ offset: true }).max(40),
                z.null(),
            ]).optional(),
            accession: z.string().regex(/^\d{10}-\d{2}-\d{6}$/u).optional(),
        })).max(32).optional(),
        filings: z.array(z.union([
            z.strictObject({
                cik: z.string().regex(/^(?!0+$)\d{1,10}$/u),
                subject: z.union([
                    z.strictObject({
                        event_id: z.string().regex(/^[A-Za-z0-9._-]{1,48}$/u),
                        event_date: z.iso.date(),
                    }),
                    z.strictObject({
                        fiscal_quarter: z.union([
                            z.string().regex(/^\d{4}-Q[1-4]$/u),
                            z.null(),
                        ]).describe(
                            "Issuer fiscal year and quarter, or null if unknown.",
                        ),
                    }),
                ]),
                corrects_accession: z.string().regex(/^\d{10}-\d{2}-\d{6}$/u)
                    .describe("Explicit link to the original accession.")
                    .optional(),
                accession: z.string().regex(/^\d{10}-\d{2}-\d{6}$/u),
                accepted_at: z.union([
                    z.iso.datetime({ offset: true }).max(40),
                    z.null(),
                ]).optional(),
                form: z.string().regex(/^[A-Z0-9 ./_-]{1,24}$/u).optional(),
                items: z.string().max(200).optional(),
                report_date: z.union([z.iso.date(), z.null()]).optional(),
            }).describe(
                "Supply only verified subject matches. Without form, earnings eligibility is caller-attested.",
            ),
            z.strictObject({
                cik: z.string().regex(/^(?!0+$)\d{1,10}$/u),
                subject: z.union([
                    z.strictObject({
                        event_id: z.string().regex(/^[A-Za-z0-9._-]{1,48}$/u),
                        event_date: z.iso.date(),
                    }),
                    z.strictObject({
                        fiscal_quarter: z.union([
                            z.string().regex(/^\d{4}-Q[1-4]$/u),
                            z.null(),
                        ]).describe(
                            "Issuer fiscal year and quarter, or null if unknown.",
                        ),
                    }),
                ]),
                corrects_accession: z.string().regex(/^\d{10}-\d{2}-\d{6}$/u)
                    .describe("Explicit link to the original accession.")
                    .optional(),
                accessionNumber: z.string().regex(/^\d{10}-\d{2}-\d{6}$/u),
                acceptanceDateTime: z.union([
                    z.iso.datetime({ offset: true }).max(40),
                    z.null(),
                ]).optional(),
                form: z.string().regex(/^[A-Z0-9 ./_-]{1,24}$/u),
                items: z.string().max(200).optional(),
                reportDate: z.union([z.iso.date(), z.null()]).optional(),
            }).describe(
                "SEC submissions filings.recent projection. Supply issuer CIK and actual fiscal quarter separately.",
            ),
        ])).max(32).optional(),
        calendar: z.array(z.union([
            z.strictObject({
                cik: z.string().regex(/^(?!0+$)\d{1,10}$/u),
                fiscal_quarter: z.string().regex(/^\d{4}-Q[1-4]$/u),
                expected_date: z.iso.date(),
                source: z.enum(["issuer", "calendar", "model"]).optional(),
                max_drift_days: z.number().int().min(0).max(366).optional(),
            }),
            z.strictObject({
                cik: z.string().regex(/^(?!0+$)\d{1,10}$/u),
                fiscal_quarter: z.string().regex(/^\d{4}-Q[1-4]$/u),
                report_date: z.iso.date(),
                date_status: z.literal("estimated"),
                max_drift_days: z.number().int().min(0).max(366).optional(),
            }).describe(
                "DefiLlama earnings calendar estimates only. Resolve ticker to verified CIK and fiscal quarter first.",
            ),
        ])).max(32).optional(),
    })).min(1).max(64),
});
