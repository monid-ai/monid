import { z } from "zod";

/** `POST /search/posts` request body — the OpenAPI `DataPostSearchRequest`,
 *  optionality only. */
export const zSearchPostsBody = z.object({
    query: z.string().min(1).max(500).describe(
        "X search query, up to 500 characters, in X's own search syntax: " +
            'words, "exact phrase", OR, -word, from:user, to:user, ' +
            "since:2026-01-01, until:, lang:en, min_faves:10, filter:links, " +
            "-filter:replies.",
    ),
    type: z.enum(["top", "latest"]).describe(
        "'latest' (newest first, the vendor default) or 'top'.",
    ).optional(),
    cursor: z.string().min(1).describe(
        "`next_cursor` from the previous page, sent with the same query " +
            "and type. Omit for the first page.",
    ).optional(),
});
