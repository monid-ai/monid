import { z } from "zod";

/**
 * POST /v1/parse/url JSON body — mirror of the `UrlRequest` schema in
 * https://api.pageparse.dev/openapi.json (2026-12-11). Optionality only
 * (D25): `detail` has the vendor default `markdown`.
 */
export const zPageParseParseUrlBody = z.object({
    // The compiled JSON Schema keeps neither z.url's protocol option nor
    // regex flags, and a .regex() on z.url replaces its `format: uri`. So
    // the URL check and a case-spelled http(s) pattern are intersected
    // (allOf) and both survive compilation.
    url: z.url({ protocol: /^https?$/ }).and(
        z.string().regex(/^[hH][tT][tT][pP][sS]?:\/\//),
    ).describe(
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
