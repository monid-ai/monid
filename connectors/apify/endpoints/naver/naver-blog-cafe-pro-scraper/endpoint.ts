import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zNaverBlogCafeProScraperBody } from "./schema/inputs.ts";
import { zNaverBlogCafeProScraperOutput } from "./schema/output.ts";

/**
 * studio001/naver-blog-cafe-pro-scraper — Naver Blog & Cafe Scraper.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Naver Blog & Cafe Scraper",
        summary:
            "Search and extract Korean Naver Blog posts and public Naver " +
            "Cafe articles with full body text, engagement stats, and " +
            "comments.",
        description:
            "Searches and extracts full Korean Naver Blog SmartEditor posts " +
            "and public Naver Cafe community articles at 256 MB RAM without " +
            "login or a browser. Returns title, author nickname, publish " +
            "date, read/comment/word/image counts, full bodyText (or 280-char " +
            "preview), and top public Cafe comments. Suited for Korean market " +
            "sentiment analysis, K-beauty/consumer brand monitoring, and " +
            "community research. For general Naver web, news, image, and " +
            "video SERP listings, see apify#johnvc/naver-search-api.",
        docsUrl: "https://apify.com/studio001/naver-blog-cafe-pro-scraper",
        categories: ["web-search", "web-extraction"],
        notes: [
            "Zero-browser 256 MB RAM actor (proxy-free by default) — typical " +
            "runs finish in seconds.",
            "Billing: post_extracted ($0.0014) is charged only per public " +
            "post extracted (status='ok'); member-only, deleted, or " +
            "unavailable posts emit diagnostic rows at $0 item charge (only " +
            "the $0.00005 actor start fee applies).",
            "maxPostsPerQuery applies per selected source (blog and/or cafe) " +
            "for each query.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/naver-blog-cafe-pro-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~naver-blog-cafe-pro-scraper/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published defaults for sources and
            // per-query cap read by usage.estimate (D25).
            body: zNaverBlogCafeProScraperBody.extend({
                sources: zNaverBlogCafeProScraperBody.shape.sources.unwrap()
                    .default(["blog", "cafe"]),
                maxPostsPerQuery: zNaverBlogCafeProScraperBody.shape
                    .maxPostsPerQuery.unwrap().default(15),
            }),
        },
    },
    output: { schema: zNaverBlogCafeProScraperOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.00005 },
                },
                post_extracted: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "posts",
                    // vendor charge event: "post-extracted"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0014 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const lower = body.sources.map((source) =>
                source.trim().toLowerCase()
            );
            const hasBlog = lower.includes("blog");
            const hasCafe = lower.includes("cafe");
            const sourceCount = (hasBlog ? 1 : 0) + (hasCafe ? 1 : 0) || 2;
            const queryCount = body.queries.length > 0
                ? body.queries.length
                : 1;
            return {
                counts: {
                    post_extracted: queryCount * sourceCount *
                        body.maxPostsPerQuery,
                },
            };
        },
        /** Excludes zero-charge member-only and unavailable rows. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const billed = rows.filter((row) => {
                const status = utils.json.optionalStr(row, "$.status");
                return status === undefined || status === "ok";
            });
            return { counts: { post_extracted: billed.length } };
        },
    },
});
