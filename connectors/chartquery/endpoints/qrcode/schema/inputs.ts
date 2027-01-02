import { z } from "zod";

/**
 * /v1/qrcode query params — mirrors the vendor OpenAPI
 * (https://docs.chartquery.com). Optionality only; strict, so an unknown key is rejected.
 * `share` is not an input: the endpoint always sends it.
 */
export const zChartqueryQrcodeQueryParams = z.strictObject({
    data: z.string().min(1).describe(
        "Data to encode: a URL, text, mailto:, tel:, WIFI: or vCard string.",
    ),
    size: z.number().describe(
        "Size in pixels (width = height). Default 200.",
    ).optional(),
    format: z.enum(["svg", "png"]).describe(
        "Image format. Default svg.",
    ).optional(),
    ec_level: z.enum(["L", "M", "Q", "H"]).describe(
        "Error correction level. Default M.",
    ).optional(),
    color: z.string().describe(
        "Module color as CSS hex, e.g. #000.",
    ).optional(),
    background: z.string().describe(
        "Background color, or transparent. Default #fff.",
    ).optional(),
    margin: z.number().describe(
        "Quiet zone in modules. Default 4.",
    ).optional(),
});
