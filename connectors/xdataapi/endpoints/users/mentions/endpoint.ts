import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserPathParams } from "../../../schema/common.ts";
import { zMentionsQueryParams } from "./schema/inputs.ts";

/** GET /v1/users/{user}/mentions — List the latest X posts that mention a user. */
export default defineEndpoint({
    meta: {
        displayName: "Get Mentions of an X User",
        summary: "List the latest X posts that mention a user.",
        description:
            "Tweets that mention an account, by handle or user id, newest " +
            "first, with full text, author and engagement counts. The " +
            "account's own tweets are left out. For a mention together with " +
            "other conditions send the query to tweets/search.",
        docsUrl: "https://xdataapi.io/docs/search",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "`count` is the most a page holds. The provider currently reads " +
            "X once per call here, so a `count` above 20 still gives about " +
            "20 tweets. Follow `next_cursor` for more.",
        ],
    },
    request: { method: "GET", path: "/users/{user}/mentions" },
    input: {
        schema: {
            pathParams: zUserPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zMentionsQueryParams.extend({
                count: zMentionsQueryParams.shape.count.unwrap().default(20),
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
