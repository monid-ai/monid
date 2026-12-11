import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zDesignMdQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "DESIGN.md",
        summary:
            "A website's design system as a DESIGN.md file that coding agents build from.",
        description: "The site as a DESIGN.md: the open design-system " +
            "format that coding agents (Claude Code, Cursor, Codex, Google " +
            "Stitch) read to build in a given style. YAML front matter with " +
            "the color, typography, radius, spacing and component tokens " +
            "(buttons with hover and pressed states, cards, inputs), then " +
            "Overview, Colors, Typography, Layout, Elevation, Shapes, " +
            "Components, Responsive and Do's and Don'ts. Measured on the " +
            "live page in a real browser plus its stylesheets; values the " +
            "page does not give are left out, never guessed, and no AI " +
            "model writes the file. Passes the format's own linter. " +
            "format=md returns the file itself.",
        docsUrl: "https://miromiro.app/api/docs/design-md",
        categories: ["web-extraction"],
        notes: [
            "format=md carries no usage envelope, so those calls settle at " +
            "the list rate even when the cache served them.",
        ],
    },
    request: { method: "GET", path: "/design-md" },
    input: { schema: { queryParams: zDesignMdQueryParams } },
    usage: {
        /** 20 credits (the brand read and the token extraction together),
         *  +5 with render=true — https://miromiro.app/api/pricing
         *  (2026-12-11). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: 20 + (data.input.queryParams.render === true ? 5 : 0),
            },
        }),
        /** JSON carries the vendor's count; the md file does not, so it
         *  settles at the list rate. */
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
                        : 20 + (render === true ? 5 : 0),
                },
            };
        },
    },
});
