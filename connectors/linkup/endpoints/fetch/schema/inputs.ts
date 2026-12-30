import { z } from "zod";
import { zFlag, zJsonSchema } from "../../../schema/common.ts";

/**
 * Linkup /fetch request body — mirrors `FetchInput` from
 * https://api.linkup.so/v1/openapi.json. Strict: every field that moves the
 * price is modeled, so an unknown key is rejected here rather than sent
 * unpriced.
 */
export const zLinkupFetchBody = z.object({
    // a pattern, not `z.url({ protocol })`: that compiles to `format: uri`
    // alone, which lets ftp:// through
    url: z.url().regex(/^[Hh][Tt][Tt][Pp][Ss]?:\/\/\S+$/).describe(
        "The public web page or PDF to read.",
    ),
    mode: z.enum(["standard", "pro"]).describe(
        "'standard' (default) for regular pages. 'pro' for pages that are " +
            "hard to retrieve; 5x the price of a plain fetch.",
    ).optional(),
    renderJs: zFlag.describe(
        "Run the page's JavaScript before reading it (default false). " +
            "Needed for client-side-rendered pages, which otherwise come " +
            "back almost empty.",
    ).optional(),
    includeRawContent: zFlag.describe(
        "Also return the page's source in rawContent, with its " +
            "contentType. The PDF we tested came back without it. " +
            "Default false.",
    ).optional(),
    includeRawHtml: zFlag.describe(
        "Deprecated, use includeRawContent. Also return the HTML in " +
            "rawHtml. Default false.",
    ).optional(),
    extractImages: zFlag.describe(
        "Also list the page's images (alt, url) in images. Default false.",
    ).optional(),
    schema: zJsonSchema.describe(
        "JSON Schema of data to extract from the page into data, as an " +
            "object or as JSON text; its root must be of type 'object'. " +
            "Fields the page does not state are left out, even required " +
            "ones. Adds $0.001.",
    ).optional(),
    instructions: z.string().max(4000).describe(
        "Extraction rules the schema cannot express, at most 4,000 " +
            "characters. Requires schema.",
    ).optional(),
}).strict();
