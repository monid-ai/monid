import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zChartqueryChartQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/chart — Render a Chart.js chart and get links to the image.
 *
 * Billing: 5 credits per call.
 */
export default defineEndpoint({
    meta: {
        displayName: "ChartQuery Chart",
        summary: "Render a Chart.js chart and get links to the image.",
        description:
            "Render a chart from a Chart.js config (bar, line, pie, doughnut, " +
            "radar, scatter and more) and get links to the stored image: " +
            "render_url is the image itself, view_url a page showing it, " +
            "embed_url an iframe. Links last 3 days on the free plan " +
            "(watermarked), 6 months on paid plans.",
        docsUrl: "https://docs.chartquery.com",
        categories: ["charts"],
        notes: ["5 ChartQuery credits per call."],
    },
    request: { method: "GET", path: "/v1/chart" },
    input: {
        schema: { queryParams: zChartqueryChartQueryParams },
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
