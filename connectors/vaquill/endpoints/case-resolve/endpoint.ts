import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Resolve Case Citations",
        summary: "Turn reporter citations into cases.",
        description:
            "Resolve reporter citations such as `410 U.S. 113` to the cases they name, up to 100 per call. An ambiguous citation lists every candidate and picks none.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
        notes: ["A citation that matches no case is free."],
    },
    request: { method: "POST", path: "/us/cases/resolve" },
    input: { schema: { body: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 2 },
        },
        estimate: ({ data }) => {
            const asked = data.input.body.citations;
            return {
                counts: {
                    RESULT: asked.filter((c, at) =>
                        asked.indexOf(c) === at
                    ).length,
                },
            };
        },
        /** Only a citation that names a case (or several) is billed, once
         *  however often it was sent. */
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.results");
            const rows = Array.isArray(found) ? found : [];
            const asked = data.input.body.citations;
            const hits = rows.map((row) =>
                row !== null && typeof row === "object" &&
                    !Array.isArray(row) && typeof row.index === "number" &&
                    (row.status === "resolved" || row.status === "ambiguous")
                    ? asked[row.index]
                    : null
            ).filter((c) => c !== null);
            return {
                counts: {
                    RESULT:
                        hits.filter((c, at) => hits.indexOf(c) === at).length,
                },
            };
        },
        /** The vendor charges misses too, so its claim is adopted only when
         *  every row found something. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.creditsConsumed",
            );
            const found = utils.json.optionalGet(data.output, "$.results");
            const rows = Array.isArray(found) ? found : [];
            const allFound = rows.every((row) =>
                row !== null && typeof row === "object" &&
                !Array.isArray(row) &&
                (row.status === "resolved" || row.status === "ambiguous")
            );
            return {
                credits: {
                    ...(typeof value === "number" && allFound
                        ? { default: value }
                        : {}),
                },
                output: rest,
            };
        },
    },
});
