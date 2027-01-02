import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Landing Page Check",
        summary: "Check one landing page for what stops a visitor acting.",
        description:
            "Reads one public page and returns findings on its headline, " +
            "calls to action, forms, mobile setup and contact path, each " +
            "with a fix.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["seo"],
    },
    endpoint: "/site/landing-page",
    request: { method: "POST", path: "/site-check/tools/landing_page_check" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
