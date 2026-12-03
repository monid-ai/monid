import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zChartqueryBarcodeQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/barcode — Make a barcode (EAN, UPC, Code 128 and more) and get links to the image.
 *
 * Billing: 3 credits per call.
 */
export default defineEndpoint({
    meta: {
        displayName: "ChartQuery Barcode",
        summary:
            "Make a barcode (EAN, UPC, Code 128 and more) and get links to the image.",
        description:
            "Encode data as a barcode (Code 128, Code 39, EAN-13, EAN-8, UPC-A, " +
            "UPC-E, ITF-14 and more; SVG or PNG) and get links to the stored " +
            "image: render_url is the image itself, view_url a page showing it, " +
            "embed_url an iframe.",
        docsUrl: "https://docs.chartquery.com",
        categories: ["charts"],
        notes: ["3 ChartQuery credits per call."],
    },
    request: { method: "GET", path: "/v1/barcode" },
    input: {
        schema: { queryParams: zChartqueryBarcodeQueryParams },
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
            consumes: { credit: "default", amount: 3 },
        },
    },
});
