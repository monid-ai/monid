import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserPathParams } from "../../../schema/common.ts";
import { zUserTweetsQueryParams } from "./schema/inputs.ts";

/** GET /v1/users/{user}/tweets — Get the latest posts of an X user. */
export default defineEndpoint({
    meta: {
        displayName: "Get X Posts of a User",
        summary: "Get the latest posts of an X user.",
        description:
            "The timeline of one account, by handle or user id: newest " +
            "first, retweets included, replies only with `replies: true`. " +
            "Each tweet is full, with engagement counts, media and links. " +
            "Send `since_id` or `since` to get only what is new since the " +
            "last call. For many accounts use users/tweets/batch.",
        docsUrl: "https://xdataapi.io/docs/pagination",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "With `since_id` or `since` and nothing new, the list is empty " +
            "and free.",
        ],
    },
    request: { method: "GET", path: "/users/{user}/tweets" },
    input: {
        schema: {
            pathParams: zUserPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zUserTweetsQueryParams.extend({
                count: zUserTweetsQueryParams.shape.count.unwrap().default(20),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "tweets",
            description: "tweets returned",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});
