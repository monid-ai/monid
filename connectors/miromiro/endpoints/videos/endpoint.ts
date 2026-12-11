import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zVideosQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Videos",
        summary:
            "Every video a web page declares: files, og:video and player embeds.",
        description:
            "Every video a public page declares: <video> and <source> files, " +
            "og:video, player embeds (YouTube, Vimeo, Wistia, Loom), JSON-LD " +
            "VideoObjects and direct video-file links, each tagged by source, " +
            "with the poster image when the page declares one.",
        docsUrl: "https://miromiro.app/api/docs/videos",
        categories: ["web-extraction"],
        notes: [
            "Reads the initial HTML: videos mounted by a JavaScript player at runtime need render=true.",
            "Embeds are player pages, not downloadable files.",
        ],
    },
    request: { method: "GET", path: "/videos" },
    input: { schema: { queryParams: zVideosQueryParams } },
    usage: {
        /** 1 credit per page, +5 when render=true runs a browser —
         *  https://miromiro.app/api/pricing (2026-12-11). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: 1 + (data.input.queryParams.render === true ? 5 : 0),
            },
        }),
    },
});
