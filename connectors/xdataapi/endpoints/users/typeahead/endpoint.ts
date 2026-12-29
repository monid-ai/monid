import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTypeaheadQueryParams } from "./schema/inputs.ts";

/** GET /v1/users/typeahead — Find X accounts whose handle or name starts with a text. */
export default defineEndpoint({
    meta: {
        displayName: "Find X Handles by Name",
        summary: "Find X accounts whose handle or name starts with a text.",
        description:
            "Up to about 10 accounts whose handle or name starts with `q`, " +
            "in the order the x.com search box suggests them. Returns short " +
            "profiles: id, handle, name, avatar, verification, location. " +
            "Follower counts and bio are not included; pass the handle to " +
            "users/{handle} or users/batch for those. Suited to finding the " +
            "handle of a person or a company.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "1 credit per call with a match, whatever the number of " +
            "accounts.",
        ],
    },
    request: { method: "GET", path: "/users/typeahead" },
    input: {
        schema: {
            queryParams: zTypeaheadQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with matches",
            description: "calls that returned at least one account",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** Priced per call, not per account: 0 or 1. */
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: Math.min(1, utils.json.num(data.output, "$.items")),
            },
        }),
    },
});
