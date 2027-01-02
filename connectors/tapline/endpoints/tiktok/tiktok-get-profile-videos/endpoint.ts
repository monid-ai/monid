import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokGetProfileVideosQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "TikTok Get Profile Videos",
        summary:
            "Get the videos of a TikTok user, newest or most popular first.",
        description:
            "Get the videos of a TikTok user by username, newest or most popular first, with views, likes, comments, shares and captions.",
        notes: [
            "Up to 35 videos per page; send `max_cursor` for the next page.",
            "The profile can be named by handle, user ID or secUid.",
            "`include_exact_stats=true` reads exact counts, downloads and region.",
        ],
        docsUrl: "https://tapline.sh/docs/tiktok",
        categories: ["tiktok"],
    },
    endpoint: "/tiktok/profile/videos",
    request: { method: "GET", path: "/v1/tiktok/profile/videos" },
    input: {
        schema: {
            queryParams: z.union([
                zTiktokGetProfileVideosQueryParams.required({ handle: true }),
                zTiktokGetProfileVideosQueryParams.required({ user_id: true }),
                zTiktokGetProfileVideosQueryParams.required({ sec_uid: true }),
            ]),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "pages with results",
                    description:
                        "one call whose response carried a non-empty result list",
                    consumes: { credit: "default", amount: 1 },
                },
                exact_stats: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "exact-stats reads",
                    description:
                        "the app feed pages read with include_exact_stats=true, one per 20 videos",
                    consumes: { credit: "default", amount: 1 },
                },
            },
        },
        /** A page holds up to 35 videos, so at most two feed pages. */
        estimate: ({ data }) => ({
            counts: {
                call: 1,
                exact_stats: data.input.queryParams.include_exact_stats === true
                    ? 2
                    : 0,
            },
        }),
        evidence: ({ data }) => {
            const videos = (data.output as { videos?: unknown } | null)?.videos;
            const count = Array.isArray(videos) ? videos.length : 0;
            const isExact =
                data.input.queryParams?.include_exact_stats === true;
            return {
                counts: {
                    call: count > 0 ? 1 : 0,
                    exact_stats: isExact ? Math.ceil(count / 20) : 0,
                },
            };
        },
    },
});
