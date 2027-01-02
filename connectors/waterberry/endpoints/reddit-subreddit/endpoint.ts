import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zRedditSubredditBody } from "./schema/inputs.ts";

/** POST /v1/reddit/subreddit — Read subreddit metadata and posts */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry Reddit Subreddit",
        summary:
            "Extract subreddit metadata, rules, and up to 1,000 public posts for 1 credit.",
        description:
            "Reads a public Reddit community URL and returns subreddit " +
            "metadata, subscriber count, rules, and structured posts with " +
            "scores, authors, and comment counts.",
        docsUrl: "https://waterberry.prowisebr.com/docs#catalog",
        categories: ["reddit"],
        notes: [
            "1 credit per call ($0.00224 on Monid).",
        ],
    },
    request: { method: "POST", path: "/reddit/subreddit" },
    input: { schema: { body: zRedditSubredditBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "subreddit read",
            description: "1 credit per subreddit read",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});
