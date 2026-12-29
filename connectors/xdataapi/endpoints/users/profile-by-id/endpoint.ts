import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserIdPathParams } from "../../../schema/common.ts";

/** GET /v1/users/id/{id} — Get one X profile by numeric user id. */
export default defineEndpoint({
    meta: {
        displayName: "Get an X Profile by User Id",
        summary: "Get one X profile by numeric user id.",
        description:
            "One public X profile by numeric user id, the key to store " +
            "because it stays the same when the user changes the handle. " +
            "Same profile as users/{handle}. For more than one id use " +
            "users/batch.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "A free 404 `not_found` has `reason`: suspended, deactivated, " +
            "nonexistent, age_restricted or unavailable.",
        ],
    },
    request: { method: "GET", path: "/users/id/{id}" },
    input: {
        schema: {
            pathParams: zUserIdPathParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "profiles",
            description: "profiles returned",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
    },
});
