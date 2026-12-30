import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSpectrumMapQueryParams } from "./schema/inputs.ts";

/**
 * GET /spectrum-map — stored spectrum holdings by country and band.
 *
 * Flat $0.03 when the page is billable. An empty page answers
 * `resultCount: 0` and `billable: false` and bills zero. PER_CALL
 * cannot express that, so the model is PER_UNIT RESULT at $0.03 and
 * evidence counts 1 only when `billable` is true and `resultCount` > 0.
 */
export default defineEndpoint({
    meta: {
        displayName: "Spectrum Map",
        summary:
            "Get stored spectrum holdings by country and band.",
        description: "Published AST SpaceMobile spectrum holdings, the " +
            "same records as the FindSpaceMobile spectrum map. Filter " +
            "with `company`, `system`, `country`, or `band`. With no " +
            "company or system, the response is the published AST " +
            "holdings. Other tracked companies return an empty page " +
            "with `billable: false`. An unknown country answers 400. A " +
            "known country with no published holding answers 200 with " +
            "`resultCount: 0` and `billable: false`. A holding is not a " +
            "grant.",
        docsUrl: "https://findspacemobile.com/spectrum",
        categories: ["government-data"],
        notes: [
            "$0.03 per call when the page is billable. Free when " +
            "`billable` is false or `resultCount` is 0.",
            "company defaults to tracked. limit defaults to 10 and is " +
            "capped at 25. offset defaults to 0.",
            "An unknown company, system, or country answers 400 and is " +
            "not charged.",
        ],
    },
    request: { method: "GET", path: "/spectrum-map" },
    input: {
        schema: {
            queryParams: zSpectrumMapQueryParams.extend({
                company: zSpectrumMapQueryParams.shape.company.unwrap()
                    .default("tracked"),
                limit: zSpectrumMapQueryParams.shape.limit.unwrap()
                    .default(10),
                offset: zSpectrumMapQueryParams.shape.offset.unwrap()
                    .default(0),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.03 },
            label: "billable spectrum page",
            description:
                "one per call that returns a billable spectrum page; an " +
                "empty page is free",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const billable = utils.json.optionalGet(
                data.output,
                "$.billable",
            ) === true;
            const resultCount = utils.json.optionalNum(
                data.output,
                "$.resultCount",
            ) ?? 0;
            return {
                counts: {
                    RESULT: billable && resultCount > 0 ? 1 : 0,
                },
            };
        },
    },
});
