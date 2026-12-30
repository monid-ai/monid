import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry } from "../../schema/common.ts";

const zDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** GET /v1/changes — what changed for one country in a bounded window. Priced
 *  per change returned: most windows hold few or none, and an empty answer
 *  costs nothing. `limit` is the vendor's own default, materialized. */
export default defineEndpoint({
    meta: {
        displayName: "Get Dataset Changes",
        summary: "See which of one country's facts were revised in the " +
            "dataset, and when.",
        description: "The dated revision log of the dataset for one country " +
            "over at most 90 days, newest first: a value that was revised " +
            "(old and new value) or a note that was rewritten. A revision " +
            "can be a correction as well as a new rule, so this is not a " +
            "feed of changes in the law, and an empty list means only that " +
            "the dataset was not revised. Use it to decide whether to look " +
            "a stored value up again with " +
            "passportarchitect#v1/matrix/countries/{iso2}, which carries " +
            "its own verification date.",
        notes: [
            "`date` is the day the dataset was revised, not the day a rule " +
            "took effect.",
            "`since` and `until` are both required, at most 90 days apart.",
            "Value changes are logged from the date in " +
            "`meta.value_changes_logged_from`. An empty list costs nothing.",
            "`meta.total` says how many matched. There is no paging: use a " +
            "shorter window if it is above 10.",
        ],
    },
    request: { method: "GET", path: "/v1/changes" },
    input: {
        schema: {
            queryParams: z.object({
                country: zCountry,
                since: zDate.describe("First day, YYYY-MM-DD, inclusive."),
                until: zDate.describe(
                    "Last day, YYYY-MM-DD, inclusive, at most 90 days " +
                        "after `since`.",
                ),
                limit: z.number().int().min(1).max(10).default(10)
                    .describe("Most changes to return, 1 to 10."),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "changes returned",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
});
