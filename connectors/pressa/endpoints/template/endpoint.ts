import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTemplateSlugPathParams } from "../../schema/common.ts";

/**
 * `GET /public_templates/{slug}`: what a caller needs before rendering.
 * The allowlist of ../templates/endpoint.ts, plus what only one template has.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get a Document Template",
        summary: "Get a PDF template's data schema, a complete example and " +
            "how to fill it.",
        description: "Read one public template before rendering it: the " +
            "JSON `schema` of its data, `sample_data` that renders as it " +
            "is, `instructions` on what each field expects, the `colors` it " +
            "comes in, and its LaTeX source (MIT licensed). Build your data " +
            "from the sample, then render the template. Free.",
        docsUrl: "https://pressa.dev/templates",
        categories: ["document-generation"],
    },
    request: { method: "GET", path: "/public_templates/{slug}" },
    input: { schema: { pathParams: zTemplateSlugPathParams } },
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
                "description",
                "instructions",
                "compiler",
                "schema",
                "sample_data",
                "latex_with_placeholders",
                "license",
            ];
            return {
                template: $.pick(
                    $.get(data.output, "$.template"),
                    shown.map((key) => `$.${key}`),
                ),
            };
        },
    },
});
