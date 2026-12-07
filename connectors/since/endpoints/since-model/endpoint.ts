import { defineEndpoint } from "@shared/core";
import { zSinceModelPathParams } from "./schema/inputs.ts";

/**
 * `GET /v1/since/{model}` — what has changed since one model's training
 * data ends. Free and without a key.
 */
export default defineEndpoint({
    meta: {
        displayName: "Since.dev Changes Since a Model's Training",
        summary: "What ended, what ends next, and which packages broke " +
            "since a model's knowledge cutoff, free.",
        description: "For one AI model: the day its training data ends, " +
            "the models, APIs and runtimes that have ended since (newest " +
            "first), the end dates still ahead (the soonest of each), and " +
            "the packages with the most breaking changes since, with " +
            "counts. Give the model id as its maker's API calls it. Use it " +
            "to learn what an agent running on that model cannot know. " +
            "Answers 404 not_listed when the model's cutoff is not known.",
        docsUrl: "https://since.dev/docs",
        categories: ["software-changes"],
    },
    endpoint: "/since/{model}",
    request: { method: "GET", path: "/since/{model}" },
    input: { schema: { pathParams: zSinceModelPathParams } },
});
