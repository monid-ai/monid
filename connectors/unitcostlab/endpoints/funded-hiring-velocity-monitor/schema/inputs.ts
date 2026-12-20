import { z } from "zod";

// Companion input to POST /v1/monitors/preview. Product is fixed at the binding.
export const zSnapshot = z.strictObject({
    event: z.union([
        z.union([
            z.strictObject({
                kind: z.literal("funding"),
                funding_id: z.string().regex(
                    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                ),
                occurred_at: z.iso.datetime({ offset: true }).max(40).describe(
                    "Exact event instant with offset, if known.",
                ).optional(),
                occurred_on: z.iso.date().describe(
                    "Announcement or signing date when the time is unknown. Excludes the entire local event day.",
                ).optional(),
                time_zone: z.string().max(64).describe(
                    "Required for date-only events.",
                ).optional(),
                company_id: z.string().regex(
                    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                ).describe(
                    "Stable legal entity ID, not the parent group name.",
                ),
                employer_domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
                region: z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u)
                    .describe(
                        "Same geographic filter on every board. For awards use the place of performance.",
                    ),
            }),
            z.strictObject({
                kind: z.literal("federal_award"),
                contract_id: z.string().regex(
                    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                ),
                uei: z.string().regex(/^[A-Z0-9]{12}$/u),
                occurred_at: z.iso.datetime({ offset: true }).max(40).describe(
                    "Exact event instant with offset, if known.",
                ).optional(),
                occurred_on: z.iso.date().describe(
                    "Announcement or signing date when the time is unknown. Excludes the entire local event day.",
                ).optional(),
                time_zone: z.string().max(64).describe(
                    "Required for date-only events.",
                ).optional(),
                company_id: z.string().regex(
                    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                ).describe(
                    "Stable legal entity ID, not the parent group name.",
                ),
                employer_domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
                region: z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u)
                    .describe(
                        "Same geographic filter on every board. For awards use the place of performance.",
                    ),
            }),
        ]),
        z.strictObject({
            kind: z.literal("federal_award"),
            company_id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u)
                .describe("Stable legal entity ID, not the parent group name."),
            employer_domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
            time_zone: z.string().max(64),
            usaspending: z.strictObject({
                piid: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u),
                date_signed: z.iso.date(),
                recipient: z.strictObject({
                    recipient_uei: z.string().regex(/^[A-Z0-9]{12}$/u),
                }),
                place_of_performance: z.strictObject({
                    location_country_code: z.literal("USA"),
                    state_code: z.string().regex(/^[A-Z]{2}$/u),
                }),
            }).describe(
                "USAspending /api/v2/awards/{id}/ projection. Use the award recipient, not its parent or mailing address.",
            ),
        }),
        z.strictObject({
            kind: z.literal("funding"),
            company_id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u)
                .describe("Stable legal entity ID, not the parent group name."),
            employer_domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
            region: z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u).describe(
                "Same geographic filter on every board. For awards use the place of performance.",
            ),
            aviato: z.strictObject({
                roundId: z.union([
                    z.number().int().min(1).max(9007199254740991).gt(0),
                    z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u),
                ]),
                announcedUtc: z.number().int().min(1).max(253402300799),
            }).describe(
                "AnyAPI aviato_funding_rounds projection for the verified employer domain. UTC epoch seconds, no investor data.",
            ),
        }),
    ]),
    samples: z.array(z.strictObject({
        observed_at: z.iso.datetime({ offset: true }).max(40),
        company_id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u)
            .describe("Stable legal entity ID, not the parent group name."),
        employer_domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
        region: z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u).describe(
            "Same geographic filter on every board. For awards use the place of performance.",
        ),
        uei: z.string().regex(/^[A-Z0-9]{12}$/u).optional(),
        complete: z.boolean().describe(
            "All pages of the same employer board and region were observed.",
        ),
        job_ids: z.array(
            z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u),
        ).max(500).describe(
            "Stable scoped IDs, mapped across reposts and migrations. Supply these or board.",
        ).optional(),
        board: z.union([
            z.strictObject({
                provider: z.literal("greenhouse"),
                board_id: z.string().regex(
                    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                ),
                total: z.number().int().min(0).max(9007199254740991),
                jobs: z.array(z.strictObject({
                    id: z.union([
                        z.number().int().min(1).max(9007199254740991).gt(0),
                        z.string().regex(
                            /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                        ),
                    ]),
                    internal_job_id: z.union([
                        z.union([
                            z.number().int().min(1).max(9007199254740991).gt(0),
                            z.string().regex(
                                /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                            ),
                        ]),
                        z.null(),
                    ]),
                    first_published: z.union([
                        z.iso.datetime({ offset: true }).max(40),
                        z.null(),
                    ]).optional(),
                    department: z.string().min(1).max(60).optional(),
                    regions: z.array(
                        z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u)
                            .describe(
                                "Same geographic filter on every board. For awards use the place of performance.",
                            ),
                    ).min(1).max(20).describe(
                        "Verified work regions. Omit on every row only if all postings were already filtered to the sample region.",
                    ).optional(),
                })).max(1500),
            }).describe(
                "Greenhouse jobs and meta.total for the same query. Use internal_job_id across posts. Null denotes a prospect post.",
            ),
            z.strictObject({
                provider: z.literal("ashby"),
                board_id: z.string().regex(
                    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                ),
                jobs: z.array(z.strictObject({
                    id: z.union([
                        z.number().int().min(1).max(9007199254740991).gt(0),
                        z.string().regex(
                            /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/u,
                        ),
                    ]),
                    isListed: z.boolean(),
                    publishedAt: z.union([
                        z.iso.datetime({ offset: true }).max(40),
                        z.null(),
                    ]).optional(),
                    department: z.string().min(1).max(60).optional(),
                    regions: z.array(
                        z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u)
                            .describe(
                                "Same geographic filter on every board. For awards use the place of performance.",
                            ),
                    ).min(1).max(20).describe(
                        "Verified work regions. Omit on every row only if all postings were already filtered to the sample region.",
                    ).optional(),
                })).max(1500),
            }).describe(
                "Public Ashby job projection. Only listed posts are counted. PublishedAt may be a republication.",
            ),
        ]).optional(),
    })).min(1).max(64),
});
