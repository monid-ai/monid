import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";

/**
 * `GET /public_templates`: the gallery, whole. It takes no parameters and
 * does not page: about 50 short entries, 28 KB.
 *
 * `render_url` and `render_hint` name Pressa's own address, which this
 * catalog reaches through `#public_templates/{slug}/render`; they are left
 * out so a caller does not follow them past the gateway.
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
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, ["render_url", "render_hint"]),
    },
});
