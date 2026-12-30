import { z } from "zod";

/**
 * `POST /v2/web_search/contents` request body: the `ContentsRequest`
 * schema from the Telnyx OpenAPI spec (team-telnyx/openapi spec3.json,
 * commit 129679f8), optionality only (D25). Strict: the service silently
 * ignores unknown keys (checked live 2026-12-08, a `bogus` key returned
 * 200), so a misspelled option would otherwise be dropped without an
 * error.
 */
export const zTelnyxContentsBody = z.object({
    urls: z.array(z.url().regex(/^[Hh][Tt][Tt][Pp][Ss]?:\/\/\S+$/)).min(1)
        .max(20).describe(
            "The pages to fetch, 1 to 20 absolute http or https URLs. A URL that cannot be " +
                "fetched is left out of `results` rather than failing the call.",
        ),
    formats: z.array(z.enum(["html", "markdown", "metadata"])).max(3)
        .describe(
            "Which content to return per page: `html`, `markdown`, " +
                "`metadata`. The service returns `html` and `metadata` " +
                "when omitted. Best-effort: a freshly crawled page may " +
                "also carry `html` when you asked only for `markdown`.",
        ).optional(),
    crawl_timeout: z.number().int().min(1).max(60).describe(
        "Seconds allowed for fetching each URL, 1 to 60.",
    ).optional(),
    max_age: z.number().int().min(0).nullable().describe(
        "Oldest cached copy to accept, in seconds. `null` accepts a " +
            "cached copy of any age.",
    ).optional(),
}).strict();
