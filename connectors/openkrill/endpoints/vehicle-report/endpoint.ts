import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Vehicle Report",
        summary:
            "Crash ratings, recalls, complaint counts and fuel economy of a US car.",
        description:
            "Give a VIN, or year, make and model. Returns NHTSA crash " +
            "ratings, recalls, complaint counts by component and EPA fuel " +
            "economy. Complaint texts are never returned. Not a valuation " +
            "or a history report.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["government-data"],
    },
    endpoint: "/us/vehicle-report",
    request: { method: "POST", path: "/cars/tools/get_vehicle_report" },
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
