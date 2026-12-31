import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zExitPlanGetPath } from "./schema/inputs.ts";

/** GET /exit-plans/{id} (free). */
export default defineEndpoint({
    meta: {
        displayName: "Get Exit Plan",
        summary: "Read an Exit Plan you created, by id.",
        description:
            "Read an Exit Plan created with Create Exit Plan on the same account, by its id: status, company, creation time and the full report.",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/exit-plans/{id}" },
    input: { schema: { pathParams: zExitPlanGetPath } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
