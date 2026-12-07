import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";
import { z } from "zod";
import { zOpinionId } from "../../schema/case-law.ts";

const zPath = z.object({ opinion_id: zOpinionId });

export default defineEndpoint({
    meta: {
        displayName: "Get Opinion Text",
        summary: "The full text of one opinion.",
        description:
            "The text of one opinion of a decision, as HTML or plain text.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/opinions/{opinion_id}" },
    input: { schema: { queryParams: zInput, pathParams: zPath } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 6 },
        },
    },
});
