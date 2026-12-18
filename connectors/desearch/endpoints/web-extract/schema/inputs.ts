import { z } from "zod";

/** `GET /web/extract` query params — the OpenAPI mirror (D25). */
export const zWebExtractQueryParams = z.object({
    url: z.string().min(1).describe(
        "Public URL to fetch, e.g. https://example.com/article.",
    ),
    format: z.enum(["text", "markdown", "html"]).optional().describe(
        "Output format (vendor default text). text: the page's main " +
            "content as plain text. markdown: headings, lists, tables and " +
            "code kept. html: the page HTML.",
    ),
    js: z.enum(["true", "false"]).optional().describe(
        "Render the page in a headless browser first (for pages built by " +
            "JavaScript). Exactly 'true' or 'false'; 'true' costs more.",
    ),
    wait: z.number().int().min(0).max(30_000).optional().describe(
        "Extra wait in milliseconds after the page loads; only with " +
            "js=true.",
    ),
    full_page: z.enum(["true", "false"]).optional().describe(
        "With format=text, return all visible text of the page instead " +
            "of its main content. Exactly 'true' or 'false'.",
    ),
}).strict();
