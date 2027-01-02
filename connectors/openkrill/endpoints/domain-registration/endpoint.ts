import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Domain Registration Lookup",
        summary:
            "Whether a domain is registered, with registrar, dates and nameservers.",
        description: "Reads the registry over RDAP and returns registration " +
            "status, registrar, created, updated and expiry dates and " +
            "nameservers. Registrant and other contact details are never " +
            "returned.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["government-data"],
    },
    endpoint: "/domain/registration",
    request: {
        method: "POST",
        path: "/mailcheck/tools/lookup_domain_registration",
    },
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
