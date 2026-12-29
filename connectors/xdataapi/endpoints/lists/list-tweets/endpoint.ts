import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zListPathParams } from "../../../schema/common.ts";
import { zListTweetsQueryParams } from "./schema/inputs.ts";

/** GET /v1/lists/{id}/tweets — Get the latest posts of an X list. */
export default defineEndpoint({
    meta: {
        displayName: "Get Posts of an X List",
        summary: "Get the latest posts of an X list.",
        description:
            "The tweets of a public X list, newest first, each with full " +
            "text, author and engagement counts. One list covers all its " +
            "members, so with `since_id` or `since` one call watches many " +
            "accounts.",
        docsUrl: "https://xdataapi.io/docs/pagination",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "A private or unknown list gives an empty page, not an error.",
        ],
    },
    request: { method: "GET", path: "/lists/{id}/tweets" },
    input: {
        schema: {
            pathParams: zListPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zListTweetsQueryParams.extend({
                count: zListTweetsQueryParams.shape.count.unwrap().default(20),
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
