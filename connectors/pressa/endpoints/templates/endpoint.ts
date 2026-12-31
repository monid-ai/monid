import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";

/**
 * `GET /public_templates`: the gallery, whole. It takes no parameters and
 * does not page: about 50 short entries, 28 KB.
 *
 * An allowlist, as in ../../provider.ts. `render_url` and `render_hint` are
 * not on it: they name Pressa's own address, which this catalog reaches
 * through `#public_templates/{slug}/render`.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Document Templates",
        summary: "List the ready-made PDF templates: invoices, resumes, " +
            "letters, reports and more.",
        description: "List every public document template with its slug, " +
            "document type, design, colours, a one-line summary and a " +
            "preview image. Use it to pick a design, then read that " +
            "template for its schema and render it. Free.",
        docsUrl: "https://pressa.dev/templates",
        categories: ["document-generation"],
    },
    request: { method: "GET", path: "/public_templates" },
    input: { schema: { queryParams: z.object({}).strict() } },
    usage: { model: { kind: UsageModelKind.FREE } },
    output: {
        fromResponse: ({ data, utils }) => {
            const $ = utils.json;
            const shown = [
                "slug",
                "title",
                "category",
                "summary",
                "pairs_with",
                "document",
                "design",
                "colors",
                "page_url",
                "preview_image_url",
            ];
            return {
                templates: ($.get(data.output, "$.templates") as Json[]).map((
                    entry,
                ) => $.pick(entry, shown.map((key) => `$.${key}`))),
            };
        },
    },
});
