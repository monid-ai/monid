import { z } from "zod";

// Companion input to POST /v1/monitors/preview. Product is fixed at the binding.
export const zSnapshot = z.strictObject({
    products: z.array(z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u)).min(2)
        .max(2),
    samples: z.array(z.strictObject({
        observed_at: z.iso.datetime({ offset: true }).max(40),
        reports: z.array(z.strictObject({
            origin_id: z.string().regex(/^[\w.-]{1,64}$/u).describe(
                "Original anonymous case ID, shared across verified copies. Never infer it from similar wording.",
            ).optional(),
            incentivized: z.boolean().nullable().optional(),
            case_id: z.string().regex(/^[\w.-]{1,64}$/u).describe(
                "Stable anonymous story ID. Reuse it for reposts and later updates.",
            ),
            source: z.enum([
                "capterra",
                "g2",
                "reddit",
                "hacker_news",
                "other",
            ]),
            status: z.enum(["complaint", "considering", "switched"]).describe(
                "Use switched only for an explicit account of a completed move.",
            ),
            from: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u),
            to: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u).optional(),
            triggers: z.array(
                z.enum([
                    "price",
                    "reliability",
                    "integration",
                    "export",
                    "features",
                    "support",
                    "usability",
                    "other",
                ]),
            ).max(8).optional(),
        })).max(32).optional(),
        reviews: z.array(z.union([
            z.strictObject({
                origin_id: z.string().regex(/^[\w.-]{1,64}$/u).describe(
                    "Original anonymous case ID, shared across verified copies. Never infer it from similar wording.",
                ).optional(),
                incentivized: z.boolean().nullable().optional(),
                source: z.literal("capterra"),
                id: z.union([
                    z.string().regex(/^[\w.-]{1,54}$/u),
                    z.number().int().min(0).max(9007199254740991),
                ]),
                product: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u)
                    .describe(
                        "Normalized ID of the reviewed destination from the Capterra request.",
                    ),
                switchedFrom: z.union([
                    z.array(
                        z.strictObject({
                            slug: z.string().min(1).max(48).regex(
                                /^[^\p{Cc}]+$/u,
                            ),
                        }),
                    ).max(10),
                    z.null(),
                ]).optional(),
                alternativesConsidered: z.union([
                    z.array(
                        z.strictObject({
                            slug: z.string().min(1).max(48).regex(
                                /^[^\p{Cc}]+$/u,
                            ),
                        }),
                    ).max(10),
                    z.null(),
                ]).optional(),
                reason_tags: z.array(
                    z.enum([
                        "price",
                        "reliability",
                        "integration",
                        "export",
                        "features",
                        "support",
                        "usability",
                        "other",
                    ]),
                ).max(8).describe(
                    "Tags derived from switchingReasons only. Do not upload raw text.",
                ).optional(),
            }),
            z.strictObject({
                source: z.literal("g2"),
                id: z.union([
                    z.string().regex(/^[\w.-]{1,54}$/u),
                    z.number().int().min(0).max(9007199254740991),
                ]),
                productSlug: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u),
                switchedFrom: z.boolean().nullable().describe(
                    "A yes/no flag alone cannot identify the previous product.",
                ).optional(),
            }),
        ])).max(50).describe(
            "Selected fields from G2 or Capterra items. Exclude raw comments and reviewer profiles.",
        ).optional(),
    })).min(1).max(64),
});
