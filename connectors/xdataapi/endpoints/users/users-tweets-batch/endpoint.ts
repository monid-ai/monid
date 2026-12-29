import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUsersTweetsBatchBody } from "./schema/inputs.ts";

/** POST /v1/users/tweets/batch — Get the newest posts of up to 50 X users in one call. */
export default defineEndpoint({
    meta: {
        displayName: "Get Latest X Posts of Many Users",
        summary: "Get the newest posts of up to 50 X users in one call.",
        description:
            "The newest tweets of up to 50 users in one call, `count` for " +
            "each (1 to 20, default 3), as one entry per user in input " +
            "order. Takes numeric user ids; users/batch turns handles into " +
            "ids. An entry with no tweets gives the reason when it is " +
            "known, for example protected or suspended. Send `since_id` or " +
            "`since` to get only newer tweets. Suited to monitoring a set " +
            "of accounts.",
        docsUrl: "https://xdataapi.io/docs/batch",
        notes: [
            "`next_cursor` of an entry continues that timeline on " +
            "users/{user}/tweets, with the same `replies` value.",
        ],
    },
    request: { method: "POST", path: "/users/tweets/batch" },
    input: {
        schema: {
            // vendor default, stated so that the estimate reads the page size
            body: zUsersTweetsBatchBody.extend({
                count: zUsersTweetsBatchBody.shape.count.unwrap().default(3),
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
            counts: {
                RESULT: data.input.body.ids.length * data.input.body.count,
            },
        }),
    },
});
