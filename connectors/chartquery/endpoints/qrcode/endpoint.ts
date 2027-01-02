import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zChartqueryQrcodeQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/qrcode — Make a QR code and get links to the image.
 *
 * Billing: 3 credits per call.
 */
export default defineEndpoint({
    meta: {
        displayName: "ChartQuery QR Code",
        summary: "Make a QR code and get links to the image.",
        description:
            "Encode text, a URL, an email, a Wi-Fi network or a vCard as a QR " +
            "code (SVG or PNG, size, colors, error correction) and get links to " +
            "the stored image: render_url is the image itself, view_url a page " +
            "showing it, embed_url an iframe.",
        docsUrl: "https://docs.chartquery.com",
        categories: ["charts"],
        notes: ["3 ChartQuery credits per call."],
    },
    request: { method: "GET", path: "/v1/qrcode" },
    input: {
        schema: { queryParams: zChartqueryQrcodeQueryParams },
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
