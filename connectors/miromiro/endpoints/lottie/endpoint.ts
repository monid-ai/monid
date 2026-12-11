import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLottieQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Lottie Animations",
        summary: "The Lottie animation files a web page uses.",
        description:
            "The Lottie animations a public page uses, as URLs of their JSON " +
            "or .lottie files, each tagged by the element or attribute that " +
            "declared it (lottie-player, dotlottie-player, data attributes, JSON " +
            "references).",
        docsUrl: "https://miromiro.app/api/docs/lottie",
        categories: ["web-extraction"],
        notes: [
            "Most Lotties are injected by JavaScript at runtime: pass render=true to catch them.",
        ],
    },
    request: { method: "GET", path: "/lottie" },
    input: { schema: { queryParams: zLottieQueryParams } },
    usage: {
        /** 3 credits per page, +5 when render=true runs a browser —
         *  https://miromiro.app/api/pricing (2026-12-11). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: 3 + (data.input.queryParams.render === true ? 5 : 0),
            },
        }),
    },
});
