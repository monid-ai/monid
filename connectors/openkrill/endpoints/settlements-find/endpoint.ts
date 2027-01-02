import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Class Action Settlements",
        summary: "Find open US class action settlements by state and purchase.",
        description:
            "Returns open US settlements with who can claim, the payout " +
            "as stated, the deadline, the official claim link and the " +
            "source page with its date. US only. It is not legal advice " +
            "and never files a claim.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["legal-research"],
    },
    endpoint: "/us/class-action-settlements",
    request: { method: "POST", path: "/settlements/tools/find_settlements" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
