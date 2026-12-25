import { z } from "zod";
import { zHttpUrl, zSessionId } from "../../../schema/common.ts";

/**
 * `POST /v1/extract` body (ExtractRequest on main), the session-bound read.
 * Left out: `schema` and `prompt` (structured extraction answers 501 on
 * back.tilion.dev today) and `async_mode` (job polling is a later phase).
 */
export const zReadPageBody = z.object({
    session_id: zSessionId,
    url: zHttpUrl.describe(
        "The page to read, http or https, up to 4096 characters. It is " +
            "opened in the session's browser with the session's cookies.",
    ),
    wait_ms: z.number().int().min(0).max(60000).describe(
        "Ceiling in ms for the page to finish loading before it is read " +
            "(0 to 60000). Default 8000. Not a fixed delay: a page that is " +
            "ready sooner is read sooner; raise it for a heavy single-page " +
            "app.",
    ).optional(),
    formats: z.array(z.enum(["markdown", "text", "html", "links", "metadata"]))
        .min(1).describe(
            "What to return. Omit for markdown alone. With formats, " +
                "markdown is null unless listed; text is plain text, html " +
                "the rendered page, links the absolute link URLs, metadata " +
                "title, description, canonical, lang, Open Graph fields, " +
                "author, word_count and reading_time_min.",
        ).optional(),
    links: z.enum(["inline", "footnote", "none"]).describe(
        "How hyperlinks render in the markdown: 'inline' (default), " +
            "'footnote' ([label][n] references) or 'none' (URLs dropped).",
    ).optional(),
    max_chars: z.number().int().min(100).max(10_000_000).describe(
        "Cut the markdown and text at a block boundary at this length; " +
            "truncated true reports a cut.",
    ).optional(),
    include_images: z.boolean().describe(
        "false drops every image from the markdown. Default true.",
    ).optional(),
}).strict();
