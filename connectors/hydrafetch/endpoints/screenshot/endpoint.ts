import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zScreenshotBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Screenshot a Page",
        summary: "Capture a page as an image, viewport or full page.",
        description: "Capture any URL as an image at a desktop, laptop, " +
            "tablet or mobile size or an exact viewport, the visible screen " +
            "or the whole scrollable page, with cookie banners and popups " +
            "cleared first unless you ask to keep them. Returns the image " +
            "with its width and height. 5 credits per screenshot; a page " +
            "that could not be captured costs 0.",
        docsUrl: "https://hydrafetch.com/docs/endpoints/media",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/screenshot" },
    input: {
        schema: { body: zScreenshotBody },
        toRequest: ({ data, utils }) => {
            const body = data.input.body ?? {};
            return {
                ...data.input,
                body: utils.json.merge(body, {
                    timeout: utils.json.optionalNum(body, "$.timeout") ??
                        80_000,
                }),
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "screenshots",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
