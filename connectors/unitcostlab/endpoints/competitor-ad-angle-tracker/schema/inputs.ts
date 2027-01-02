import { z } from "zod";

// Companion input to POST /v1/monitors/preview. Product is fixed at the binding.
export const zSnapshot = z.union([
    z.strictObject({
        mode: z.literal("creative"),
        platform: z.enum(["meta", "google"]),
        advertiser_id: z.string().regex(/^[\w.:/-]{1,48}$/u),
        region: z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u),
        samples: z.array(z.strictObject({
            observed_at: z.iso.datetime({ offset: true }).max(40),
            scope_id: z.string().regex(/^[\w.:/-]{1,48}$/u).describe(
                "Freeze source, route, language, location, device and filters under one scope ID. Start another job when any change.",
            ).optional(),
            complete: z.boolean().describe(
                "All pages in the configured scope were captured. Mark a missing page false.",
            ),
            truncated: z.boolean().describe(
                "Set true if a cursor remains or a page was capped. Overrides complete.",
            ).optional(),
            ads: z.array(z.union([
                z.strictObject({
                    ad_id: z.string().regex(/^[\w.:/-]{1,48}$/u),
                    video_id: z.string().regex(/^[\w.:/-]{1,48}$/u).optional(),
                    landing_url: z.string().max(384).regex(
                        /^[hH][tT][tT][pP][sS]?:\/\/(?![^\/?#]*@)(?!.*[?&](?:token|signature|sig|access_token|x-amz-signature|email|api_key)=)[^\s]+$/u,
                    ).optional(),
                    creative_id: z.string().regex(/^[\w.:/-]{1,48}$/u).describe(
                        "Stable asset fingerprint or creative ID shared by exact ad clones.",
                    ).optional(),
                    angles: z.array(
                        z.string().min(1).max(40).regex(/^[^\p{Cc}]+$/u),
                    ).max(4),
                    status: z.enum(["active", "inactive", "stopped"])
                        .optional(),
                    started_at: z.iso.datetime({ offset: true }).max(40)
                        .optional(),
                    ended_at: z.iso.datetime({ offset: true }).max(40)
                        .optional(),
                }),
                z.strictObject({
                    id: z.string().regex(/^[\w.:/-]{1,48}$/u),
                    pageId: z.string().regex(/^[\w.:/-]{1,48}$/u),
                    active: z.boolean(),
                    linkUrl: z.union([
                        z.string().max(384).regex(
                            /^[hH][tT][tT][pP][sS]?:\/\/(?![^\/?#]*@)(?!.*[?&](?:token|signature|sig|access_token|x-amz-signature|email|api_key)=)[^\s]+$/u,
                        ),
                        z.null(),
                    ]).optional(),
                    startDate: z.union([
                        z.number().int().min(0).max(253402300799),
                        z.null(),
                    ]).describe("Unix seconds.").optional(),
                    endDate: z.union([
                        z.number().int().min(0).max(253402300799),
                        z.null(),
                    ]).describe("Unix seconds.").optional(),
                    angles: z.array(
                        z.string().min(1).max(40).regex(/^[^\p{Cc}]+$/u),
                    ).max(4),
                    video_id: z.string().regex(/^[\w.:/-]{1,48}$/u).optional(),
                    creative_id: z.string().regex(/^[\w.:/-]{1,48}$/u)
                        .optional(),
                }),
            ])).max(32).describe(
                "One advertiser only. Accepts selected AnyAPI facebook.company_ads fields plus angle tags.",
            ),
            comments: z.array(z.strictObject({
                comment_id: z.string().regex(/^[\w.:/-]{1,48}$/u),
                objection: z.string().min(1).max(40).regex(/^[^\p{Cc}]+$/u),
                ad_id: z.string().regex(/^[\w.:/-]{1,48}$/u).optional(),
                video_id: z.string().regex(/^[\w.:/-]{1,48}$/u).describe(
                    "Exact video ID, including the request ID for a single-video comment page.",
                ).optional(),
                landing_url: z.string().max(384).regex(
                    /^[hH][tT][tT][pP][sS]?:\/\/(?![^\/?#]*@)(?!.*[?&](?:token|signature|sig|access_token|x-amz-signature|email|api_key)=)[^\s]+$/u,
                ).optional(),
                posted_at: z.iso.datetime({ offset: true }).max(40).optional(),
            })).max(48).optional(),
        })).min(1).max(64),
    }),
    z.strictObject({
        mode: z.literal("brand_search"),
        keyword: z.string().min(1).max(64),
        region: z.string().regex(/^[A-Z]{2}(?:-[A-Z0-9]{1,8})?$/u),
        owned_domains: z.array(z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u))
            .min(1).max(16),
        authorized_domains: z.array(
            z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
        ).max(32).optional(),
        authorized_advertiser_ids: z.array(
            z.string().regex(/^[\w.:/-]{1,48}$/u),
        ).max(32).optional(),
        samples: z.array(z.strictObject({
            observed_at: z.iso.datetime({ offset: true }).max(40),
            scope_id: z.string().regex(/^[\w.:/-]{1,48}$/u).describe(
                "Freeze source, route, language, location, device and filters under one scope ID. Start another job when any change.",
            ).optional(),
            complete: z.boolean().describe(
                "All pages in the configured scope were captured. Mark a missing page false.",
            ),
            truncated: z.boolean().describe(
                "Set true if a cursor remains or a page was capped. Overrides complete.",
            ).optional(),
            results: z.array(z.union([
                z.strictObject({
                    placement: z.enum(["sponsored", "organic"]),
                    advertiser_id: z.string().regex(/^[\w.:/-]{1,48}$/u)
                        .optional(),
                    landing_url: z.string().max(384).regex(
                        /^[hH][tT][tT][pP][sS]?:\/\/(?![^\/?#]*@)(?!.*[?&](?:token|signature|sig|access_token|x-amz-signature|email|api_key)=)[^\s]+$/u,
                    ).optional(),
                    library_ad: z.strictObject({
                        advertiserId: z.string().regex(/^[\w.:/-]{1,48}$/u),
                        creativeId: z.string().regex(/^[\w.:/-]{1,48}$/u),
                        domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
                        firstShown: z.iso.date(),
                        lastShown: z.iso.date(),
                    }).describe(
                        "Optional Google Ads Transparency record for comparison only. Never a standalone keyword sighting.",
                    ).optional(),
                }),
                z.strictObject({
                    page: z.number().int().min(1).max(10),
                    blockPosition: z.enum(["top", "middle", "bottom", "rhs"]),
                    position: z.number().int().min(1).max(100),
                    type: z.literal("RESULT"),
                    url: z.string().max(384).regex(
                        /^[hH][tT][tT][pP][sS]?:\/\/(?![^\/?#]*@)(?!.*[?&](?:token|signature|sig|access_token|x-amz-signature|email|api_key)=)[^\s]+$/u,
                    ),
                    domain: z.string().max(253).regex(/^[a-zA-Z\d.-]+$/u),
                }),
            ])).max(32).describe(
                "Explicit keyword placements or Cloro result.ads[] text ad fields. Exclude shopping redirects. An advertiser library alone cannot establish a keyword sighting.",
            ),
        })).min(1).max(64),
    }),
]);
