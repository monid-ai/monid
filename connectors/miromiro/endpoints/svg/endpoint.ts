import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSvgQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "SVGs",
        summary:
            "A web page's inline SVGs as paste-ready code, plus its .svg files.",
        description:
            "Every SVG on a public page: inline <svg> elements returned as " +
            "ready-to-paste code, plus references to external .svg files. For " +
            "grabbing icons and vector logos, or collecting a site's icon set.",
        docsUrl: "https://miromiro.app/api/docs/svgs",
        categories: ["web-extraction"],
        notes: [
            "Responses can be large on icon-heavy pages: fields=count returns the total alone.",
        ],
    },
    request: { method: "GET", path: "/svg" },
    input: { schema: { queryParams: zSvgQueryParams } },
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
