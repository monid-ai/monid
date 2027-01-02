import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Vehicle Recalls",
        summary: "List NHTSA recalls for a car model and year.",
        description:
            "Returns each recall's campaign number, date, component, " +
            "summary, consequence and remedy, and whether NHTSA says to " +
            "park the car. By year, make and model, not by VIN.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["government-data"],
    },
    endpoint: "/us/vehicle-recalls",
    request: { method: "POST", path: "/cars/tools/list_recalls" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.002 },
            description: "0 when no source could be read, which OpenKrill " +
                "does not charge",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const status = utils.json.optionalGet(data.output, "$.status");
            const unread = [
                "unavailable",
                "capacity",
                "capacity_reached",
                "rate_limited",
                "sec_busy",
            ]
                .some((name) => name === status);
            return { counts: { RESULT: unread ? 0 : 1 } };
        },
    },
});
