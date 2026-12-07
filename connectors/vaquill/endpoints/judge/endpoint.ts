import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zJudgeId } from "../../schema/case-law.ts";

const zPath = z.object({ judge_id: zJudgeId });

export default defineEndpoint({
    meta: {
        displayName: "Get Judge",
        summary: "One judge profile.",
        description:
            "Name, dates, positions held, education and political affiliations.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/judges/{judge_id}" },
    input: { schema: { queryParams: z.strictObject({}), pathParams: zPath } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 2 },
        },
    },
});
