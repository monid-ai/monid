import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";
import { z } from "zod";
import { zCourtId } from "../../schema/case-law.ts";

const zPath = z.object({ court_id: zCourtId });

export default defineEndpoint({
    meta: {
        displayName: "Get US Court",
        summary: "One court and its coverage.",
        description:
            "One court by id, optionally with the decisions held per year. Free.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/courts/{court_id}" },
    input: { schema: { queryParams: zInput, pathParams: zPath } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
