import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTweetPathParams } from "../../../schema/common.ts";
import { zRetweetersQueryParams } from "./schema/inputs.ts";

/** GET /v1/tweets/{id}/retweeters — List the accounts that retweeted an X post. */
export default defineEndpoint({
    meta: {
        displayName: "Get Retweeters of an X Post",
        summary: "List the accounts that retweeted an X post.",
        description:
            "Profiles of the accounts that retweeted a tweet, with handle, " +
            "name, bio, location, verification and follower counts. X shows " +
            "who liked a post only to its author, so there is no equivalent " +
            "for likes.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
        ],
    },
    request: { method: "GET", path: "/tweets/{id}/retweeters" },
    input: {
        schema: {
            pathParams: zTweetPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zRetweetersQueryParams.extend({
                count: zRetweetersQueryParams.shape.count.unwrap().default(50),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "retweeters",
            description: "retweeter profiles returned",
            consumes: { credit: "default", amount: 0.5 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});
