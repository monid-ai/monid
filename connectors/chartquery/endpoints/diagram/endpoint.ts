import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zChartqueryDiagramQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/diagram — Render a Mermaid, Graphviz, PlantUML or D2 diagram and get links to the image.
 *
 * Billing: 5 credits per call.
 */
export default defineEndpoint({
    meta: {
        displayName: "ChartQuery Diagram",
        summary:
            "Render a Mermaid, Graphviz, PlantUML or D2 diagram and get links to the image.",
        description:
            "Render diagram source code (Mermaid, Graphviz, PlantUML, D2 and " +
            "more) and get links to the stored image: render_url is the image " +
            "itself, view_url a page showing it, embed_url an iframe.",
        docsUrl: "https://docs.chartquery.com",
        categories: ["charts"],
        notes: ["5 ChartQuery credits per call."],
    },
    request: { method: "GET", path: "/v1/diagram" },
    input: {
        schema: { queryParams: zChartqueryDiagramQueryParams },
        /** `share=true` (fixed): ChartQuery stores the image and answers JSON links instead of image bytes. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, share: true },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
