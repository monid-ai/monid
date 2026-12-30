import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zStyleguideQueryParams } from "./schema/inputs.ts";

/**
 * `GET /styleguide`: 10 credits per styleguide; `data: null` (nothing
 * could be read) costs 0, and the evidence mirrors that.
 */
export default defineEndpoint({
    meta: {
        displayName: "Read a Styleguide",
        summary: "Extract a website's design system: colours, type scale, " +
            "spacing, radii, shadows and components.",
        description: "Read a website the way a designer would and get its " +
            "design tokens back: the colour palette with roles and a dark " +
            "mode palette, the type scale (families, sizes, weights, line " +
            "heights, letter spacing) and web fonts, spacing, radii and " +
            "shadows, primary and secondary buttons, panels, header and " +
            "tabs, contrast checks, and ready-to-use CSS variables, " +
            "Tailwind and shadcn themes. Point it at a domain's homepage or " +
            "at one page. 10 credits per styleguide; a site that could not " +
            "be read costs 0.",
        docsUrl: "https://hydrafetch.com/docs/concepts/brand",
        categories: ["web-extraction"],
    },
    request: { method: "GET", path: "/styleguide" },
    input: { schema: { queryParams: zStyleguideQueryParams } },
    timeouts: { requestMs: 120_000, runMs: 120_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "styleguides",
            description: "sites whose design system was read",
            consumes: { credit: "default", amount: 10 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const guide = utils.json.optionalGet(data.output, "$.data");
            return {
                counts: {
                    RESULT: guide !== undefined && guide !== null ? 1 : 0,
                },
            };
        },
    },
});
