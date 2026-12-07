import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zDocketId } from "../../schema/case-law.ts";

const zPath = z.object({ docket_id: zDocketId });

export default defineEndpoint({
    meta: {
        displayName: "Get Docket",
        summary: "One docket record.",
        description:
            "Court, docket number, caption, dates, assigned judge, cause and the ids of its decisions.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/dockets/{docket_id}" },
    input: { schema: { queryParams: z.strictObject({}), pathParams: zPath } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 2 },
        },
    },
});
