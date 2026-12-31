import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zPeopleCountBody } from "./schema/inputs.ts";

/** POST /people/count: how many people match (free). */
export default defineEndpoint({
    meta: {
        displayName: "Count People",
        summary:
            "Count the people a set of filters matches, by country, department and seniority. Free.",
        description:
            "The filters of getprospect#people/search in, the number of matching people out, optionally broken down by country, department and seniority, or as a table of their combinations (pivot). Free. Use it to size an audience and tighten the filters before paying for getprospect#people/search.",
        docsUrl: "https://getprospect.com/api-docs/people-count",
        categories: ["people-enrichment"],
        notes: ["At least one include filter is required."],
    },
    request: { method: "POST", path: "/people/count" },
    input: { schema: { body: zPeopleCountBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
