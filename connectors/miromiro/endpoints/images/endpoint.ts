import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zImagesQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Images",
        summary:
            "Every image a web page declares, at its largest size, tagged by source.",
        description:
            "Every image declared in a public page: <img> src, srcset, <picture>, " +
            "CSS background-image, favicons and og:image, each tagged by source " +
            "with its alt text when declared. Each image comes once, at the " +
            "largest size the page offers; lazy-load placeholders are left out. " +
            "For recovering a page's imagery for a redesign, an archive or a " +
            "moodboard.",
        docsUrl: "https://miromiro.app/api/docs/images",
        categories: ["web-extraction"],
        notes: [
            "Images loaded by JavaScript on scroll need render=true.",
        ],
    },
    request: { method: "GET", path: "/images" },
    input: { schema: { queryParams: zImagesQueryParams } },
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
