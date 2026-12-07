import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zOralArgumentId } from "../../schema/case-law.ts";

const zPath = z.object({ argument_id: zOralArgumentId });

export default defineEndpoint({
    meta: {
        displayName: "Get Oral Argument",
        summary: "One oral argument record.",
        description:
            "Court, docket, caption, date, duration, judges and whether audio is available.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/oral-arguments/{argument_id}" },
    input: { schema: { queryParams: z.strictObject({}), pathParams: zPath } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 2 },
        },
    },
});
