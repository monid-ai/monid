import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/matrix/schema — definitions of the available fields. */
export default defineEndpoint({
    meta: {
        displayName: "Get Field Definitions",
        summary: "Get the id, type, unit and meaning of each available fact.",
        description: "The definition of every field the lookup and " +
            "comparison endpoints accept: id, label, type, unit, family " +
            "and description. Free. Use it to choose field ids for " +
            "passportarchitect#v1/matrix/countries/{iso2} and " +
            "passportarchitect#v1/compare, or to read a value correctly.",
    },
    request: { method: "GET", path: "/v1/matrix/schema" },
    input: { schema: { queryParams: zNoQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
