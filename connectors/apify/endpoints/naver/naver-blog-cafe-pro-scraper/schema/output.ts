import { z } from "zod";

/**
 * studio001/naver-blog-cafe-pro-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-09 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zNaverBlogCafeProScraperOutputItem = z.object({
    source: z.any().optional(),
    query: z.any().optional(),
    postId: z.any().optional(),
    communityId: z.any().optional(),
    communityName: z.any().optional(),
    boardName: z.any().optional(),
    url: z.any().optional(),
    title: z.any().optional(),
    authorNickname: z.any().optional(),
    publishedAt: z.any().optional(),
    readCount: z.any().optional(),
    commentCount: z.any().optional(),
    wordCount: z.any().optional(),
    charCount: z.any().optional(),
    imageCount: z.any().optional(),
    bodyText: z.any().optional(),
    status: z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zNaverBlogCafeProScraperOutput = z.array(
    zNaverBlogCafeProScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
