import { z } from "zod";

/**
 * POST /v1/parse/url JSON body — mirror of the `UrlRequest` schema in
 * https://api.pageparse.dev/openapi.json (2026-12-11). Optionality only
 * (D25): `detail` has the vendor default `markdown`.
 */
export const zPageParseParseUrlBody = z.object({
    // z.url's protocol option is lost when compiled to JSON Schema, so the
    // regex carries the http(s)-only rule into the doc.
    url: z.url({ protocol: /^https?$/ }).regex(/^https?:\/\//i).describe(
        "Public http(s) link that points straight at a PDF or image " +
            "file (PNG, JPEG, TIFF, WebP, BMP, GIF), not a viewer or " +
            "login page. Example: https://arxiv.org/pdf/1706.03762",
    ),
    detail: z.enum(["markdown", "full"]).describe(
        "markdown (vendor default): the whole document as Markdown. " +
            "full: also returns `pages`, with each page's Markdown, " +
            "plain text, text lines with bounding boxes and OCR " +
            "confidence, table cells, and layout blocks. Same price.",
    ).optional(),
});
