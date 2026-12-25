import { z } from "zod";

/**
 * /v1/barcode query params — mirrors the vendor OpenAPI
 * (https://docs.chartquery.com). Optionality only; strict, so an unknown key is rejected.
 * `share` is not an input: the endpoint always sends it.
 */
export const zChartqueryBarcodeQueryParams = z.strictObject({
    data: z.string().min(1).describe(
        "Data to encode, e.g. 4006381333931 for an EAN-13.",
    ),
    type: z.enum([
        "code128",
        "code39",
        "code39ext",
        "code93",
        "code93ext",
        "ean13",
        "ean8",
        "ean5",
        "ean2",
        "upca",
        "upce",
        "itf",
        "itf14",
        "codabar",
        "msi",
        "pharmacode",
        "code11",
        "gs1-128",
        "gs1-databar",
        "gs1-databar-limited",
        "gs1-databar-expanded",
        "identcode",
        "leitcode",
        "postnet",
        "planet",
        "plessey",
    ]).describe(
        "Barcode format. Default code128.",
    ).optional(),
    format: z.enum(["svg", "png"]).describe(
        "Image format. Default svg.",
    ).optional(),
    height: z.number().describe(
        "Bar height in pixels. Default 80.",
    ).optional(),
    show_text: z.boolean().describe(
        "Show the human-readable text under the bars.",
    ).optional(),
});
