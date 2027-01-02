import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCodeQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Section to Code",
        summary:
            "Turn one section of a live web page into clean Tailwind, HTML, React, Vue, Elementor or Shopify code.",
        description: "Point it at a URL and a section (hero, header, " +
            "footer, pricing, features, testimonials, faq, cta) or a CSS " +
            "selector: MiroMiro loads the page in a real browser, reads the " +
            "styles, theme and images the page actually shows, and returns " +
            "paste-ready code with the design tokens that section uses. The " +
            "code carries what a screenshot cannot: hover, focus and pressed " +
            "states, the site's own breakpoints, exact colors, spacing and " +
            "radii, looping CSS animations, and the original image and font " +
            "URLs. Every response lists the page's other sections, best " +
            "first, so a caller can pick one and call again; previewUrl " +
            "shows the result rendered and downloadUrl is the code as a " +
            "file. framework=elementor returns an importable template of " +
            "native widgets; framework=shopify a theme section.",
        docsUrl: "https://miromiro.app/api/docs/code",
        categories: ["web-extraction"],
        notes: [
            "Always runs in a real browser at no surcharge; render=true " +
            "is only needed together with screenshot.",
            "Entrance and scroll-in animations come back in their final, " +
            "visible state: the site's JavaScript does not come along.",
            "A selector that matches nothing answers 404 with the sections " +
            "that do exist; summary.truncated is true when a section passed " +
            "400 elements and was cut short.",
            "previewUrl and pagePreviewUrl are unlisted pages that expire " +
            "after 30 days.",
        ],
    },
    request: { method: "GET", path: "/code" },
    input: { schema: { queryParams: zCodeQueryParams } },
    usage: {
        /** 10 credits per section, +5 when render=true runs the separate
         *  screenshot browser — https://miromiro.app/api/pricing
         *  (2026-12-11). Renaming a cached section (name=) is 0. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: 10 + (data.input.queryParams.render === true ? 5 : 0),
            },
        }),
    },
});
