import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zNoQuery } from "./schema/inputs.ts";

/** `GET /v1/insights/sources` — postings and hiring companies per job
 *  board and ATS. 3 credits for an answer that lists sources; JobsPipe
 *  sends no receipt here. It takes no parameters. */
export default defineEndpoint({
    meta: {
        displayName: "Coverage by Source",
        summary:
            "Count active postings and hiring companies per job board and " +
            "ATS source.",
        description:
            "List every job board and applicant tracking system in the " +
            "corpus; counts are the current stock, refreshed about every " +
            "6 hours. Returns each source's active posting count, " +
            "distinct hiring companies and top 20 hiring companies. " +
            "Suited for judging coverage of a market or board before " +
            "searching. To search the postings of a source, filter " +
            "jobspipe#jobs/search on it (source_or).",
        docsUrl:
            "https://docs.jobspipe.dev/reference/insights/insights-sources",
        categories: ["jobs"],
        notes: [
            "3 credits when the call returns data.",
        ],
    },
    request: { method: "GET", path: "/insights/sources" },
    input: {
        schema: { queryParams: zNoQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "call with sources",
            description:
                "3 credits for an answer that lists sources; an empty answer " +
                "costs nothing",
        },
        /** One answer with data. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 when `sources` lists one. Should
         *  one come, the receipt ÷ 3 credits is the units. */
        evidence: ({ data, utils }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                return { counts: { RESULT: 0 } };
            }
            const receipt = [
                utils.json.optionalGet(body, "$.metadata.credits_charged"),
                utils.json.optionalGet(body, "$.credits_charged"),
                utils.json.optionalGet(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                ),
            ].find((v) =>
                typeof v === "number" && Number.isInteger(v) && v >= 0
            );
            if (typeof receipt === "number") {
                return { counts: { RESULT: receipt / 3 } };
            }
            return {
                counts: {
                    RESULT:
                        Array.isArray(body.sources) && body.sources.length > 0
                            ? 1
                            : 0,
                },
            };
        },
    },
});
