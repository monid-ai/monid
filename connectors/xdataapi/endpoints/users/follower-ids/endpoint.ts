import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserPathParams } from "../../../schema/common.ts";
import { zFollowerIdsQueryParams } from "./schema/inputs.ts";

/** GET /v1/users/{user}/followers/ids — List the numeric ids of the followers of an X user. */
export default defineEndpoint({
    meta: {
        displayName: "Get Follower Ids of an X User",
        summary: "List the numeric ids of the followers of an X user.",
        description:
            "Follower user ids only, no profiles: the cheapest way to " +
            "compare audiences or to see who followed or left between two " +
            "reads. Pass ids to users/batch for the profiles. For followers " +
            "with profiles use users/{user}/followers.",
        docsUrl: "https://xdataapi.io/docs/pagination",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "X does not serve every follower list to every read. Such a " +
            "call is a free 403 `access_denied`; a retry can succeed.",
        ],
    },
    request: { method: "GET", path: "/users/{user}/followers/ids" },
    input: {
        schema: {
            pathParams: zUserPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zFollowerIdsQueryParams.extend({
                count: zFollowerIdsQueryParams.shape.count.unwrap().default(
                    200,
                ),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "ids",
            description: "follower ids returned",
            consumes: { credit: "default", amount: 0.02 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});
