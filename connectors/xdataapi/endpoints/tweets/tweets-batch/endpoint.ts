import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTweetsBatchBody } from "./schema/inputs.ts";

/** POST /v1/tweets/batch — Get up to 100 X posts by id in one call. */
export default defineEndpoint({
    meta: {
        displayName: "Get X Posts in Bulk",
        summary: "Get up to 100 X posts by id in one call.",
        description:
            "Up to 100 public tweets by id in one call, in input order, " +
            "each with full text, author profile, engagement counts, media " +
            "and links. Ids that are deleted, private or unknown are listed " +
            "in `errors` with a code and cost nothing. Suited to refreshing " +
            "the engagement counts of a stored set of tweets.",
        docsUrl: "https://xdataapi.io/docs/batch",
    },
    request: { method: "POST", path: "/tweets/batch" },
    input: {
        schema: {
            body: zTweetsBatchBody,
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
            counts: { RESULT: data.input.body.ids.length },
        }),
    },
});
