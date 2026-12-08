import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zTiktokVideosPathParams,
    zTiktokVideosQueryParams,
} from "./schema/inputs.ts";

/**
 * GET /v1/tiktok/profiles/{handle}/videos: one page of a profile's videos.
 *
 * The vendor prices this route at 1 credit plus 2 per hosted file when
 * `hostMedia=true` (`x-socialfetch-pricing`, max 49). This connector does
 * not mirror `hostMedia`, so every page is the flat 1 credit.
 */
export default defineEndpoint({
    meta: {
        displayName: "List TikTok Profile Videos",
        summary: "List videos from a TikTok profile by handle.",
        description: "List one page of videos from a TikTok profile by " +
            "handle. Each video has its id, caption, creation time, public " +
            "URL, thumbnail, duration, pinned and ad flags, stats (views, " +
            "likes, comments, shares and saves) and download URLs. Sort by " +
            "latest or popular, leave pinned videos out, or ask for a " +
            "smaller response with trim. Free AI labels per video are " +
            "available with labels. Page with data.page.nextCursor while " +
            "data.page.hasMore is true. Look up the profile itself with " +
            "socialfetch#v1/tiktok/profiles/{handle}.",
        docsUrl:
            "https://www.socialfetch.dev/docs/api/v1/tiktok/profiles/handle/videos/get",
        categories: ["tiktok"],
        notes: [
            "1 credit per page. A not_found or private answer is still " +
            "charged.",
            "Read data.lookupStatus before reading an empty data.videos: " +
            "private and not_found always come with no videos, while found " +
            "with no videos means the account has none on this page.",
            "The vendor's hostMedia option is not offered here; video and " +
            "download URLs point at the platform CDN and can expire.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/profiles/{handle}/videos" },
    input: {
        schema: {
            pathParams: zTiktokVideosPathParams,
            queryParams: zTiktokVideosQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
