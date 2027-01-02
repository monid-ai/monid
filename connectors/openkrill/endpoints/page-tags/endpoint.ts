import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Page Share Tags",
        summary: "Read a page's title, description and Open Graph share tags.",
        description:
            "Reads one public page and reports its title, description, " +
            "canonical address, Open Graph and share-card tags, and what " +
            "is missing for a link preview. For a full SEO audit use " +
            "/seo/audit-page.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["seo"],
    },
    endpoint: "/site/page-tags",
    request: { method: "POST", path: "/site-check/tools/check_page_tags" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
        },
    },
    output: {
        /** `twitter:creator` and `twitter:site` can name a person, so both go. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "feedback_ask",
                "creator",
                "creator:id",
                "site",
            ]),
    },
});
