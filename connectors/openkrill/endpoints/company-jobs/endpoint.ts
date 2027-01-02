import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Company Job Boards",
        summary:
            "Open jobs at up to 5 named companies, read from their job boards.",
        description:
            "Give company names, domains or careers links. Returns each " +
            "job's title, level, locations, workplace, salary when " +
            "published, date and apply link. Posting text is not " +
            "returned. It does not look up people or apply to jobs.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["jobs"],
    },
    endpoint: "/jobs/company",
    request: { method: "POST", path: "/company-jobs/tools/find_company_jobs" },
    input: { schema: { body: zBody } },
    timeouts: { requestMs: 90_000, runMs: 100_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.00015 },
            description: "0 when no source could be read, which OpenKrill " +
                "does not charge",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const rows = utils.json.optionalGet(data.output, "$.companies");
            const unread = Array.isArray(rows) && rows.length > 0 &&
                rows.every((row) =>
                    [
                        "unavailable",
                        "capacity",
                        "capacity_reached",
                        "rate_limited",
                        "sec_busy",
                        "deferred",
                    ]
                        .some((name) =>
                            name ===
                                utils.json.optionalGet(row, "$.status")
                        )
                );
            return { counts: { RESULT: unread ? 0 : 1 } };
        },
    },
    output: {
        /** Posting text is the employer's and can carry a contact address. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "feedback_ask",
                "description",
                "summary",
            ]),
    },
});
