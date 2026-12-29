import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zListPathParams } from "../../../schema/common.ts";
import { zListMembersQueryParams } from "./schema/inputs.ts";

/** GET /v1/lists/{id}/members — List the accounts of an X list, with profiles. */
export default defineEndpoint({
    meta: {
        displayName: "Get Members of an X List",
        summary: "List the accounts of an X list, with profiles.",
        description:
            "Accounts in a public X list, as full profiles with bio, " +
            "location, verification and follower counts. Suited to turning " +
            "a curated list into a set of accounts; for its tweets use " +
            "lists/{id}/tweets.",
        docsUrl: "https://xdataapi.io/docs/pagination",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "A private or unknown list gives an empty page, not an error.",
        ],
    },
    request: { method: "GET", path: "/lists/{id}/members" },
    input: {
        schema: {
            pathParams: zListPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zListMembersQueryParams.extend({
                count: zListMembersQueryParams.shape.count.unwrap().default(50),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "members",
            description: "list members returned",
            consumes: { credit: "default", amount: 0.1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});
