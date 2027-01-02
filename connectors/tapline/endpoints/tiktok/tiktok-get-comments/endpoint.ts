import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokGetCommentsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "TikTok Get Comments",
        summary: "Get the comments on a TikTok video.",
        description:
            "Get the comments on a TikTok video, with each comment's author, text, likes, reply count and date.",
        notes: [
            "Up to 50 comments per page; pass `cursor` back while `has_more` is true.",
            "`include_author_region=true` adds commenters' countries.",
        ],
        docsUrl: "https://tapline.sh/docs/tiktok",
        categories: ["tiktok"],
    },
    endpoint: "/tiktok/video/comments",
    request: { method: "GET", path: "/v1/tiktok/video/comments" },
    input: { schema: { queryParams: zTiktokGetCommentsQueryParams } },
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
                author_region: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "pages read with include_author_region",
                    description:
                        "the add-on Tapline charges for a page read with include_author_region=true",
                    consumes: { credit: "default", amount: 4 },
                },
            },
        },
        estimate: ({ data }) => ({
            counts: {
                call: 1,
                author_region:
                    data.input.queryParams.include_author_region === true
                        ? 1
                        : 0,
            },
        }),
        evidence: ({ data }) => {
            const groups = ["comments"];
            const body = data.output;
            let call = 0;
            if (
                typeof body === "object" && body !== null &&
                !Array.isArray(body)
            ) {
                for (const key of groups) {
                    const value = (body as Record<string, unknown>)[key];
                    if (Array.isArray(value) && value.length > 0) call = 1;
                }
            }
            const addon = data.input.queryParams?.include_author_region === true
                ? call
                : 0;
            return { counts: { call, author_region: addon } };
        },
    },
});
