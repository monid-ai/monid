import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zProfilePathParams } from "./schema/inputs.ts";

/** GET /v1/users/{handle} — Get one X profile by handle. */
export default defineEndpoint({
    meta: {
        displayName: "Get an X Profile",
        summary: "Get one X profile by handle.",
        description:
            "One public X profile by handle: id, name, bio, location, " +
            "website, avatar, verification type, follower, following and " +
            "tweet counts, creation date and pinned tweet. For more than " +
            "one handle use users/batch. To find a handle from a name use " +
            "users/typeahead.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "A free 404 `not_found` has `reason`: suspended, deactivated, " +
            "nonexistent, age_restricted or unavailable. A protected " +
            "account does come back, with `protected: true`.",
            "The accounts @batch and @typeahead need the @, because those " +
            "words are routes.",
        ],
    },
    request: { method: "GET", path: "/users/{handle}" },
    input: {
        schema: {
            pathParams: zProfilePathParams,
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
