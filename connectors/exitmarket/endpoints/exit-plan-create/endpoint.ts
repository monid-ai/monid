import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zExitPlanCreateBody } from "./schema/inputs.ts";

/** POST /exit-plans ($2.99 per call). */
export default defineEndpoint({
    meta: {
        displayName: "Create Exit Plan",
        summary:
            "Build an Exit Plan report: likely acquirers, comparables and target KPIs.",
        description:
            "Build an Exit Plan for a company from its country, GICS sub-industry and basic figures: ten likely acquirers with the reason each would buy, where comparable acquired companies stood at the time of acquisition (revenue, growth, operating margin, patents), the KPIs to reach before a sale, and deal value ranges by country. Returns the report id and its chapters; read it again later with Get Exit Plan.",
        categories: ["funding-data"],
    },
    request: { method: "POST", path: "/exit-plans" },
    input: { schema: { body: zExitPlanCreateBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2.99 },
        },
    },
});
