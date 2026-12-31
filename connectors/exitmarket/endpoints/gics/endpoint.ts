import { defineEndpoint, UsageModelKind } from "@shared/core";

/** GET /gics (free). */
export default defineEndpoint({
    meta: {
        displayName: "GICS Sub-industries",
        summary:
            "GICS sub-industry codes used by the other Exit Market endpoints.",
        description:
            "List the 158 GICS sub-industry codes (8 digits) with English and Korean names. Use a code as the gics input of Likely Acquirers or Exit Plan.",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/gics" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
