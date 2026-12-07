import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zCaseId } from "../../schema/case-law.ts";

const zPath = z.object({ case_id: zCaseId });

export default defineEndpoint({
    meta: {
        displayName: "Get US Case",
        summary: "One court decision by its case id.",
        description:
            "Court, dates, parties, publication status, judges, reporter citations and the ids of its opinions. Opinion text is a separate call.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/cases/{case_id}" },
    input: { schema: { queryParams: z.strictObject({}), pathParams: zPath } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 2 },
        },
    },
});
