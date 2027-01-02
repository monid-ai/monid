import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zExtractQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Design Tokens",
        summary:
            "Every design token a web page uses, as JSON, CSS variables, a Tailwind config or W3C tokens.",
        description: "The full design-token system of a public page, read " +
            "from its CSS: colors (with the properties each is used on), " +
            "font families, sizes, weights, letter spacing and line " +
            "heights, the spacing scale, radii, border widths, box and text " +
            "shadows, opacity steps, gradients, animation durations and " +
            "easings, breakpoints and z-indexes, each with a usage count, " +
            "plus the main colors by role (primary, accent, background, " +
            "text). format=css, tailwind or dtcg return a ready-to-use file " +
            "instead of JSON; merge=true folds near-identical colors and " +
            "names them on the Tailwind scale.",
        docsUrl: "https://miromiro.app/api/docs/design-tokens",
        categories: ["web-extraction"],
        notes: [
            "When a page ships light and dark themes, the counts mix the " +
            "two: colorSchemes says so.",
            "render=true only permits the browser here: the plain read runs " +
            "first and the surcharge is charged only if the browser was " +
            "needed.",
            "format=css, tailwind and dtcg carry no usage envelope, so " +
            "those calls settle at the list rate even when the cache " +
            "served them.",
        ],
    },
    request: { method: "GET", path: "/extract" },
    input: { schema: { queryParams: zExtractQueryParams } },
    usage: {
        /** 10 credits, +5 when render=true needed the browser —
         *  https://miromiro.app/api/pricing (2026-12-11). */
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
        /** JSON carries the vendor's count; the css / tailwind / dtcg
         *  files do not (the vendor reports it in X-Quota headers, which
         *  the envelope does not hold), so they settle at the list rate. */
        evidence: ({ data, utils }) => {
            const spent = typeof data.output === "object" &&
                    data.output !== null && !Array.isArray(data.output)
                ? utils.json.optionalGet(data.output, "$.usage.creditsSpent")
                : undefined;
            const render = utils.json.optionalGet(
                data.input.queryParams ?? {},
                "$.render",
            );
            return {
                counts: {
                    CREDIT: typeof spent === "number"
                        ? spent
                        : 10 + (render === true ? 5 : 0),
                },
            };
        },
    },
});
