import { z } from "zod";

// Companion input to POST /v1/monitors/preview. Product is fixed at the binding.
export const zSnapshot = z.strictObject({
    site_domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u).describe(
        "Tracked domain including its subdomains.",
    ),
    low_backlink_max: z.number().int().min(0).max(9007199254740991).describe(
        "Inclusive threshold for highlighting citations, set by the caller.",
    ).optional(),
    samples: z.array(z.union([
        z.strictObject({
            observed_at: z.iso.datetime({ offset: true }).max(40),
            query_id: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                .describe(
                    "Stable anonymous ID for the exact question. Never send the prompt or answer.",
                ),
            model: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                .describe(
                    "Pin model version and search mode. For a hosted search with no model ID, use its surface ID.",
                ),
            market: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                .describe(
                    "Keep country, language, device and search settings fixed per ID.",
                ),
            source_id: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                .describe(
                    "Pin the collector and route. Samples from different routes never pool.",
                ).optional(),
            organic_urls: z.union([
                z.array(
                    z.string().max(300).regex(
                        /^[hH][tT][tT][pP][sS]?:\/\/[a-zA-Z\d.-]+(?:\/[a-zA-Z\d._~/-]*)?$/u,
                    ),
                ).max(20),
                z.null(),
            ]).describe(
                "Organic results in rank order. Use null for missing and [] for a measured empty list.",
            ),
            visible_citations: z.union([
                z.array(
                    z.string().max(300).regex(
                        /^[hH][tT][tT][pP][sS]?:\/\/[a-zA-Z\d.-]+(?:\/[a-zA-Z\d._~/-]*)?$/u,
                    ),
                ).max(20),
                z.null(),
            ]).describe(
                "Only links displayed as citations. Use null for a missing answer or unconfirmed search.",
            ),
            background_links: z.union([
                z.array(
                    z.string().max(300).regex(
                        /^[hH][tT][tT][pP][sS]?:\/\/[a-zA-Z\d.-]+(?:\/[a-zA-Z\d._~/-]*)?$/u,
                    ),
                ).max(20),
                z.null(),
            ]).describe(
                "Retrieved links, independent of displayed citations. Use null if unknown.",
            ),
            unavailable: z.enum([
                "NO_OVERVIEW",
                "SEARCH_NOT_CONFIRMED",
                "INCOMPLETE",
            ]).describe(
                "Reason for a missing answer. Both citation and background lists must then be null.",
            ).optional(),
            backlinks: z.union([
                z.strictObject({
                    domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
                    as_of: z.iso.date(),
                    count: z.union([
                        z.number().int().min(0).max(9007199254740991),
                        z.null(),
                    ]),
                    source: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                        .optional(),
                }),
                z.null(),
            ]).describe(
                "Same-day live domain backlinks including subdomains. Reuse one authorized total per UTC day.",
            ).optional(),
        }),
        z.strictObject({
            observed_at: z.iso.datetime({ offset: true }).max(40),
            query_id: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                .describe(
                    "Stable anonymous ID for the exact question. Never send the prompt or answer.",
                ),
            model: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                .describe(
                    "Pin model version and search mode. For a hosted search with no model ID, use its surface ID.",
                ),
            market: z.string().regex(/^[a-zA-Z\d][a-zA-Z\d._-]{0,63}$/u)
                .describe(
                    "Keep country, language, device and search settings fixed per ID.",
                ),
            coverage_complete: z.boolean().describe(
                "Use false for missing ranks, answers or retrieval lists, including AI Overview.",
            ),
            organic_results: z.union([
                z.array(
                    z.strictObject({
                        position: z.number().int().min(1).max(20),
                        link: z.string().max(300).regex(
                            /^[hH][tT][tT][pP][sS]?:\/\/[a-zA-Z\d.-]+(?:\/[a-zA-Z\d._~/-]*)?$/u,
                        ),
                    }),
                ).max(20),
                z.null(),
            ]).describe(
                "First-page Google organic positions only. Keep the original positions.",
            ),
            answer: z.union([
                z.strictObject({
                    source: z.literal("litescrape"),
                    ai_overview: z.union([
                        z.strictObject({
                            references: z.union([
                                z.array(
                                    z.strictObject({
                                        link: z.string().max(300).regex(
                                            /^[hH][tT][tT][pP][sS]?:\/\/[a-zA-Z\d.-]+(?:\/[a-zA-Z\d._~/-]*)?$/u,
                                        ),
                                    }),
                                ).max(20),
                                z.null(),
                            ]),
                        }),
                        z.null(),
                    ]),
                }).describe(
                    "Google Search with fast_mode=false. Use the same response for ranks and Overview. No retrieval list is exposed.",
                ),
                z.strictObject({
                    source: z.literal("anyapi"),
                    route: z.enum(["bright data", "dataforseo"]),
                    webSearchTriggered: z.boolean().nullable(),
                    citations: z.union([
                        z.array(
                            z.strictObject({
                                url: z.string().max(300).regex(
                                    /^[hH][tT][tT][pP][sS]?:\/\/[a-zA-Z\d.-]+(?:\/[a-zA-Z\d._~/-]*)?$/u,
                                ),
                            }),
                        ).max(20),
                        z.null(),
                    ]),
                    searchResults: z.union([
                        z.array(
                            z.strictObject({
                                url: z.string().max(300).regex(
                                    /^[hH][tT][tT][pP][sS]?:\/\/[a-zA-Z\d.-]+(?:\/[a-zA-Z\d._~/-]*)?$/u,
                                ),
                                cited: z.boolean(),
                            }),
                        ).max(20),
                        z.null(),
                    ]),
                }).describe(
                    "ChatGPT Search. Pin the actual route, retain citation and retrieval lists separately.",
                ),
            ]),
            ahrefs: z.strictObject({
                target: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
                date: z.iso.date(),
                mode: z.literal("subdomains"),
                protocol: z.literal("both"),
                metrics: z.union([
                    z.strictObject({
                        live: z.number().int().min(0).max(9007199254740991),
                    }),
                    z.null(),
                ]),
            }).describe(
                "Backlinks Stats. Use live backlinks for this target and date, never all-time or referring domains.",
            ).optional(),
        }),
    ])).min(1).max(64),
});
