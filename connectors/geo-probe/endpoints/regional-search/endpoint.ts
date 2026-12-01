import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zRegionalSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/regional-search",
    meta: {
        displayName: "Regional AI Search",
        summary:
            "Get a ChatGPT web search answer and available sources for a chosen region.",
        description: "Send a prompt and a region (South Korea, Japan, or the " +
            "United States). The result includes the region, the answer in " +
            "Markdown and available sources as a list of title and URL pairs. " +
            "Submit the same prompt in multiple markets to compare brand " +
            "mentions and cited pages.",
        categories: ["ai-search", "geo"],
    },
    request: { method: "POST", path: "/v1/marketplace/chat" },
    input: { schema: { body: zRegionalSearchBody } },
    // The upstream can spend up to 280 seconds on a single search.
    timeouts: { requestMs: 300_000, runMs: 310_000, pollMs: 1_000 },
    lifecycle: {
        state: z.strictObject({ idempotencyKey: z.string().min(1) }),
        start: async ({ data }) => ({
            kind: "RUNNING",
            state: {
                data: { idempotencyKey: data.run.runId + ":regional-search" },
            },
        }),
        poll: async ({ data, utils }) => {
            const key = data.lifecycle.state.data?.idempotencyKey ??
                data.run.runId + ":regional-search";
            const response = await utils.request({
                headers: { "Idempotency-Key": key },
            });
            if (
                response.status === 409 &&
                utils.json.optionalGet(response.body, "$.code") ===
                    "search_in_progress"
            ) {
                return { kind: "RUNNING", pollAfterMs: 2_000 };
            }
            return {
                kind: "COMPLETED",
                httpStatus: response.status,
                output: response.body,
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "completed regional searches",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
