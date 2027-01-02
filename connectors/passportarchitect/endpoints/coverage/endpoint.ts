import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/coverage — counts and dates per field, no country values. */
export default defineEndpoint({
    meta: {
        displayName: "Get Coverage",
        summary: "See how many countries each fact is verified for, and how " +
            "recently.",
        description: "For each available field: how many of the 66 countries " +
            "and territories are verified, how many are not, and the latest " +
            "verification date, plus the countries that have residence " +
            "programme records. Free. Use it when freshness or " +
            "completeness matters, before buying lookups. It returns no " +
            "country values.",
    },
    request: { method: "GET", path: "/v1/coverage" },
    input: { schema: { queryParams: zNoQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
