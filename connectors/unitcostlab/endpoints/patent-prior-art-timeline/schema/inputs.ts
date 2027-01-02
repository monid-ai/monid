import { z } from "zod";

// Companion input to POST /v1/monitors/preview. Product is fixed at the binding.
export const zSnapshot = z.strictObject({
    topic: z.string().min(1).max(100).regex(/^[^\p{Cc}]+$/u),
    cutoff_on: z.iso.date().describe(
        "Exclusive research cutoff. Same-day publications require time evidence.",
    ).optional(),
    required_features: z.array(z.string().regex(/^[\p{L}\p{N}._-]{1,24}$/u))
        .min(1).max(8).describe("Short IDs to compare within each document.")
        .optional(),
    samples: z.array(z.strictObject({
        observed_at: z.iso.datetime({ offset: true }).max(40),
        records: z.array(z.union([
            z.strictObject({
                features: z.array(z.string().regex(/^[\p{L}\p{N}._-]{1,24}$/u))
                    .max(8).describe(
                        "Features checked in this exact document version only. Never inherit them from the family.",
                    ).optional(),
                locator: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u)
                    .describe(
                        "Claim, section or page to check in the original.",
                    ).optional(),
                kind: z.literal("patent"),
                publication_id: z.string().regex(/^[A-Z]{2}[A-Z0-9]{2,30}$/u),
                family_id: z.string().regex(/^[A-Z0-9._-]{1,48}$/u).optional(),
                priority_on: z.iso.date().optional(),
                filed_on: z.iso.date().optional(),
                published_on: z.union([z.iso.date(), z.null()]).describe(
                    "Document publication, public preprint announcement or original news publication date. Omit if unknown.",
                ).optional(),
            }),
            z.strictObject({
                features: z.array(z.string().regex(/^[\p{L}\p{N}._-]{1,24}$/u))
                    .max(8).describe(
                        "Features checked in this exact document version only. Never inherit them from the family.",
                    ).optional(),
                locator: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u)
                    .describe(
                        "Claim, section or page to check in the original.",
                    ).optional(),
                kind: z.literal("epo"),
                family_id: z.string().regex(/^[A-Z0-9._-]{1,48}$/u).optional(),
                publication: z.strictObject({
                    country: z.literal("EP"),
                    "doc-number": z.string().regex(/^\d{7,8}$/u),
                    kind: z.string().regex(/^[AB]\d$/u),
                    "date-publ": z.string().regex(/^\d{8}$/u),
                }).describe(
                    "EP publication server XML root attributes. Do not use the application id as the publication number.",
                ),
                B220: z.string().regex(/^\d{8}$/u).describe("Filing date.")
                    .optional(),
                B320: z.string().regex(/^\d{8}$/u).describe("Priority date.")
                    .optional(),
            }),
            z.strictObject({
                kind: z.literal("patent_index"),
                publicationNumber: z.string().regex(
                    /^[A-Z]{2}[A-Z0-9]{2,30}$/u,
                ),
                publishedUtc: z.union([
                    z.number().int().min(-62135596800).max(253402300799),
                    z.null(),
                ]).describe(
                    "AnyAPI google.patents Unix seconds. Index lead only. Verify against the published document.",
                ).optional(),
            }),
            z.strictObject({
                features: z.array(z.string().regex(/^[\p{L}\p{N}._-]{1,24}$/u))
                    .max(8).describe(
                        "Features checked in this exact document version only. Never inherit them from the family.",
                    ).optional(),
                locator: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u)
                    .describe(
                        "Claim, section or page to check in the original.",
                    ).optional(),
                kind: z.literal("arxiv"),
                arxiv_id: z.string().max(64).regex(
                    /^(?:\d{2}(?:0[1-9]|1[0-2])\.\d{4,5}|[a-z.-]+\/\d{7})(?:v[1-9]\d*)?$/u,
                ).describe(
                    "Include the exact version suffix, e.g. v2, to attribute features to a public date.",
                ),
                submitted_on: z.iso.date().optional(),
                published_on: z.union([z.iso.date(), z.null()]).describe(
                    "Document publication, public preprint announcement or original news publication date. Omit if unknown.",
                ).optional(),
                atom_published_at: z.iso.datetime({ offset: true }).max(40)
                    .describe(
                        "Atom entry published is a submission timestamp. Supply published_on only for a verified public announcement.",
                    ).optional(),
            }),
            z.strictObject({
                features: z.array(z.string().regex(/^[\p{L}\p{N}._-]{1,24}$/u))
                    .max(8).describe(
                        "Features checked in this exact document version only. Never inherit them from the family.",
                    ).optional(),
                locator: z.string().min(1).max(48).regex(/^[^\p{Cc}]+$/u)
                    .describe(
                        "Claim, section or page to check in the original.",
                    ).optional(),
                kind: z.literal("news"),
                url: z.string().max(384).regex(
                    /^[hH][tT][tT][pP][sS]?:\/\/(?![^\/?#]*@)(?!.*[?&](?:token|signature|sig|access_token|x-amz-signature|email|api_key)=)[^\s]+$/u,
                ).describe(
                    "Use the original article URL for syndicated copies.",
                ),
                updated_on: z.iso.date().optional(),
                published_on: z.union([z.iso.date(), z.null()]).describe(
                    "Document publication, public preprint announcement or original news publication date. Omit if unknown.",
                ).optional(),
                original_verified: z.boolean().describe(
                    "For a revised article, confirm the tagged features in the original public copy, not just the latest text.",
                ).optional(),
            }),
        ])).max(32),
    })).min(1).max(64),
});
