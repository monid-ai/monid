import { z } from "zod";

/** `GET /bluesky/search-posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zBlueskySearchPostsQueryParams = z.object({
    q: z.string().min(1).max(2048).describe("Search text for version=v1.")
        .optional(),
    query: z.string().min(1).max(2048).describe("Search text for version=v2.")
        .optional(),
    version: z.enum(["v1", "v2"]).describe("v2 (default) or v1.").optional(),
    limit: z.number().int().min(1).max(100).describe("Results per page, 1-100.")
        .optional(),
    cursor: z.string().max(2048).regex(new RegExp("^[A-Za-z0-9._~:\\/+=-]+$"))
        .describe("Opaque pagination cursor.").optional(),
    sort: z.string().max(32).describe("V2: top or recent. V1: latest or top.")
        .optional(),
    author: z.string().max(512).describe(
        "Restrict to one author. V1 only, singular key.",
    ).optional(),
    lang: z.string().max(64).describe(
        "Restrict to this language code. V1 only.",
    ).optional(),
    domain: z.string().max(512).optional(),
    url: z.string().max(2048).optional(),
    since: z.string().max(64).describe(
        "Only posts after this timestamp. Both generations.",
    ).optional(),
    until: z.string().max(64).describe(
        "Only posts before this timestamp. Both generations.",
    ).optional(),
    "authors[]": z.array(z.string()).describe(
        "Restrict to these authors. V2 only, plural key.",
    ).optional(),
    "hashtags[]": z.array(z.string()).describe(
        "Restrict to these hashtags. V2 only, plural key.",
    ).optional(),
    "domains[]": z.array(z.string()).describe(
        "Restrict to posts linking these domains. V2 only.",
    ).optional(),
    "urls[]": z.array(z.string()).optional(),
    "languages[]": z.array(z.string()).optional(),
    "embeddedAtUris[]": z.array(z.string()).optional(),
    "tag[]": z.array(z.string()).describe(
        "Restrict to these hashtags. V1 only. This is the one plural filter on V1: repeat the key or pass a comma-separated list, and multiple tags are AND-matched.",
    ).optional(),
    "excludeAuthors[]": z.array(z.string()).describe(
        "Exclude these authors. V2 only, plural key. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    "excludeHashtags[]": z.array(z.string()).describe(
        "Exclude these hashtags. V2 only, plural key. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    "excludeMentions[]": z.array(z.string()).describe(
        "Exclude these mentions. V2 only, plural key. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    "excludeDomains[]": z.array(z.string()).describe(
        "Exclude posts linking these domains. V2 only. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    "excludeUrls[]": z.array(z.string()).describe(
        "Exclude posts linking these URLs. V2 only. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    "excludeLanguages[]": z.array(z.string()).describe(
        "Exclude these language codes. V2 only. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    "excludeEmbeddedAtUris[]": z.array(z.string()).describe(
        "Exclude posts embedding these records. V2 only. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    "mentions[]": z.array(z.string()).describe(
        "Restrict to posts mentioning these accounts. V2 only, plural key.",
    ).optional(),
    mentions: z.string().max(512).describe(
        "Restrict to posts mentioning this account. One value, accepted by both generations.",
    ).optional(),
    queryLanguage: z.string().describe(
        "Language of the query text. V2 only. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    threadRootUri: z.string().describe(
        "Restrict to posts of the thread with this root AT-URI. V2 only. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    replyParentUri: z.string().describe(
        "Restrict to replies to the post with this AT-URI. V2 only. Accepted and forwarded; upstream effect unverified.",
    ).optional(),
    allTime: z.boolean().optional(),
    hasMedia: z.boolean().describe("Only posts with media. V2 only.")
        .optional(),
    hasVideo: z.boolean().optional(),
    repliesOnly: z.boolean().optional(),
    excludeReplies: z.boolean().optional(),
    following: z.boolean().describe(
        "Rejected with 422. This filter only narrows results for a viewer, and public Bluesky search is always read anonymously, so it could never do anything.",
    ).optional(),
}).strict();
