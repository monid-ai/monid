import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserPathParams } from "../../../schema/common.ts";
import { zFollowingQueryParams } from "./schema/inputs.ts";

/** GET /v1/users/{user}/following — List the accounts an X user follows, with profiles. */
export default defineEndpoint({
    meta: {
        displayName: "Get Accounts an X User Follows",
        summary: "List the accounts an X user follows, with profiles.",
        description:
            "Accounts that a user follows, by handle or user id, as full " +
            "profiles with bio, location, verification and follower counts. " +
            "For the other direction use users/{user}/followers.",
        docsUrl: "https://xdataapi.io/docs/pagination",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "X does not serve every follower list to every read. Such a " +
            "call is a free 403 `access_denied`; a retry can succeed.",
        ],
    },
    request: { method: "GET", path: "/users/{user}/following" },
    input: {
        schema: {
            pathParams: zUserPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zFollowingQueryParams.extend({
                count: zFollowingQueryParams.shape.count.unwrap().default(50),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "accounts",
            description: "followed accounts returned",
            consumes: { credit: "default", amount: 0.1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});
