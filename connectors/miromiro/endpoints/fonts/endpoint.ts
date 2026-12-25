import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFontsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Fonts",
        summary:
            "The fonts a web page loads: families, weights, styles and font files.",
        description:
            "The real typography a site loads, from its full CSS cascade " +
            "(linked stylesheets, @import, inline styles): every @font-face file " +
            "with family, weight, style and format, Google Fonts links, " +
            "preloaded files, and a per-family summary of weights and styles. " +
            "Families named as a foundry demo or trial cut are flagged.",
        docsUrl: "https://miromiro.app/api/docs/fonts",
        categories: ["web-extraction"],
    },
    request: { method: "GET", path: "/fonts" },
    input: { schema: { queryParams: zFontsQueryParams } },
    usage: {
        /** 5 credits per page, +5 when render=true runs a browser —
         *  https://miromiro.app/api/pricing (2026-12-11). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: 5 + (data.input.queryParams.render === true ? 5 : 0),
            },
        }),
    },
});
