import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserPathParams } from "../../../schema/common.ts";
import { zFollowersQueryParams } from "./schema/inputs.ts";

/** GET /v1/users/{user}/followers — List the followers of an X user, with profiles. */
export default defineEndpoint({
    meta: {
        displayName: "Get Followers of an X User",
        summary: "List the followers of an X user, with profiles.",
        description: "Followers of an account, by handle or user id, as full " +
            "profiles with bio, location, verification and follower counts. " +
            "For ids alone, at a fifth of the price, use " +
            "users/{user}/followers/ids.",
        docsUrl: "https://xdataapi.io/docs/pagination",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "X does not serve every follower list to every read. Such a " +
            "call is a free 403 `access_denied`; a retry can succeed.",
        ],
    },
    request: { method: "GET", path: "/users/{user}/followers" },
    input: {
        schema: {
            pathParams: zUserPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zFollowersQueryParams.extend({
                count: zFollowersQueryParams.shape.count.unwrap().default(50),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "followers",
            description: "follower profiles returned",
            consumes: { credit: "default", amount: 0.1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});
