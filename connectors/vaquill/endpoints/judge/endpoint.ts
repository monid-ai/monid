import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJudgeId } from "../../schema/case-law.ts";

/**
 * `GET /us/judges/{judge_id}`: one judge.
 *
 * 1 credit, 3 with `include=stats` (live 2026-12-22). The statistics are
 * refunded when their count times out (`stats: null`), so that line is
 * metered on the answer.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Judge",
        summary: "Get one US judge's positions, education and case counts.",
        description:
            "One judge by id: name, birth and death dates, positions held " +
            "with their dates and courts, education, and political " +
            "affiliations. Supports case statistics by year, court, role " +
            "and outcome.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/get-a-judge",
        categories: ["legal-research"],
        notes: [
            "include: stats adds 2 credits, and not when the counts time " +
            "out (stats: null).",
            "The judge's financial disclosures are a separate call.",
        ],
    },
    request: { method: "GET", path: "/us/judges/{judge_id}" },
    input: {
        schema: {
            pathParams: z.object({ judge_id: zJudgeId }).strict(),
            queryParams: z.object({
                include: z.literal("stats").optional().describe(
                    "'stats' adds the number of cases by year, court, role " +
                        "(authored, panel) and outcome, for 2 credits more.",
                ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                judge: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "judge",
                    description: "1 when Vaquill charged the call, 0 when " +
                        "it refunded it",
                },
                stats: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 2 },
                    label: "case statistics",
                    description: "1 with include=stats, 0 when the counts " +
                        "time out (stats: null)",
                },
            },
        },
        estimate: ({ data }) => ({
            counts: {
                judge: 1,
                ...(data.input.queryParams?.include === "stats"
                    ? { stats: 1 }
                    : {}),
            },
        }),
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const stats = utils.json.optionalGet(data.output, "$.judge.stats");
            return {
                counts: {
                    judge: paid ? 1 : 0,
                    ...(paid && data.input.queryParams?.include === "stats" &&
                            stats !== undefined && stats !== null
                        ? { stats: 1 }
                        : {}),
                },
            };
        },
    },
});
