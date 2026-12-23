import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeLayoffsQuery } from "./schema/inputs.ts";

/** `GET /v1/layoffs` — US WARN Act notices. 1 credit per notice not
 *  already returned to the account this calendar month (UTC). `limit` is
 *  filled (25, the vendor's cap 100) so the hold is the page sent. */
export default defineEndpoint({
    meta: {
        displayName: "Search Layoff Notices",
        summary: "Search US WARN Act layoff and closure notices by state, " +
            "company and date.",
        description:
            "Search the WARN Act notices US employers file before mass " +
            "layoffs and closures. Returns each notice's company, matched " +
            "company key and domain, state, city, notice and effective " +
            "dates, employees affected and kind. Supports filters by " +
            "state, company, date range, minimum employees and kind. " +
            "Suited for layoff tracking, talent sourcing and account risk " +
            "signals. To read the company's hiring page, pass the matched " +
            "company key to jobspipe#jobs/companies/{key}.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/layoffs",
        categories: ["jobs"],
        notes: [
            "1 credit per notice not already returned to the same " +
            "JobsPipe account this calendar month (UTC). A search that " +
            "matches nothing costs nothing. The hold is limit (default " +
            "25) notices.",
        ],
    },
    request: { method: "GET", path: "/layoffs" },
    input: {
        schema: {
            queryParams: zJobsPipeLayoffsQuery.extend({
                limit: zJobsPipeLayoffsQuery.shape.limit.unwrap().default(25),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "notice",
            description:
                "1 credit per notice not already returned to the same " +
                "JobsPipe account this calendar month (UTC)",
        },
        /** The page as sent: `limit`. */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.limit },
        }),
        /** The receipt is the units (1 credit each). Without one, every
         *  notice in `data` (logged as `receipt_missing`); a body that is not
         *  an object bills nothing. */
        evidence: ({ data, utils, logger }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                logger.warn(
                    "JobsPipe answered a 2xx whose body is not an object: " +
                        "billed nothing (receipt_missing)",
                );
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
                return { counts: { RESULT: receipt } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            return {
                counts: {
                    RESULT: Array.isArray(body.data) ? body.data.length : 0,
                },
            };
        },
    },
});
