import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSatellitePositionsQueryParams } from "./schema/inputs.ts";

/**
 * GET /satellite-positions — current AST SpaceMobile locations.
 *
 * Flat $0.02 when the page is billable. An empty page answers
 * `resultCount: 0` and `billable: false` and bills zero. PER_CALL
 * cannot express that, so the model is PER_UNIT RESULT at $0.02 and
 * evidence counts 1 only when `billable` is true and `resultCount` > 0.
 */
export default defineEndpoint({
    meta: {
        displayName: "Satellite Positions",
        summary:
            "Get current subsatellite locations for the AST SpaceMobile fleet.",
        description: "Current SGP4 positions for the AST SpaceMobile " +
            "fleet tracked by FindSpaceMobile, from the cached CelesTrak " +
            "catalog. Filter with `company`, `system`, `satellite`, " +
            "`name`, `id`, or `norad_id`, and optionally fix the instant " +
            "with `at`. With no company or system, the response is the " +
            "tracked AST fleet. SpaceX, Rocket Lab, Iridium, Viasat, and " +
            "named partners return an empty page with `billable: false`, " +
            "because this site does not publish those fleets' positions. " +
            "Positions are a computed picture of public element sets, " +
            "not a tracking service and not a grant.",
        docsUrl: "https://findspacemobile.com",
        categories: ["government-data"],
        notes: [
            "$0.02 per call when the page is billable. Free when " +
            "`billable` is false or `resultCount` is 0.",
            "company defaults to tracked. limit defaults to 10 and is " +
            "capped at 25. offset defaults to 0.",
            "`at` must be UTC ISO-8601 with a Z suffix, like " +
            "2026-11-14T12:00:00Z. A bad `at` or `norad_id` answers 400 " +
            "and is not charged.",
            "An unknown company or system answers 400 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/satellite-positions" },
    input: {
        schema: {
            queryParams: zSatellitePositionsQueryParams.extend({
                company: zSatellitePositionsQueryParams.shape.company.unwrap()
                    .default("tracked"),
                limit: zSatellitePositionsQueryParams.shape.limit.unwrap()
                    .default(10),
                offset: zSatellitePositionsQueryParams.shape.offset.unwrap()
                    .default(0),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.02 },
            label: "billable positions page",
            description:
                "one per call that returns a billable positions page; an " +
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
