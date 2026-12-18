import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zPermitsCoverageQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Check Permit Coverage",
        summary:
            "Check which US counties and issuing offices have permit records in a state.",
        description:
            "Inspect which counties, cities, and permitting offices Isotach collects construction permits from in a given US state (`state` two-letter code required), along with date spans and record counts. Free ($0) \u2014 call this before `isotach#v1/permits/search` to confirm an empty result means no permits rather than missing county coverage.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "GET", path: "/v1/permits/coverage" },
    input: {
        schema: {
            queryParams: zPermitsCoverageQueryParams,
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
