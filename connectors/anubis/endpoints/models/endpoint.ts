import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

/**
 * `GET /v1/models`: the model ids the connector's key can call right now,
 * in the OpenAI list shape. Free: Anubis does not bill catalog reads.
 */
export default defineEndpoint({
    meta: {
        displayName: "Anubis Models",
        summary: "List the LLMs available on Anubis Router, with prices.",
        description: "List every model `anubis#v1/chat/completions` " +
            "accepts right now, in the OpenAI `{data: [{id, ...}]}` list " +
            "shape. Each entry carries its display `name`, " +
            "`context_length`, `max_output`, `pricing` (USD per token as " +
            "`prompt`/`completion`, or `per_request`) and capability labels " +
            "such as `vision` or `tools`. The list is live: disabled models " +
            "are left out. Free; call it to pick a `model` by price and " +
            "capability before a chat completion.",
        docsUrl: "https://anubisrouter.com/docs",
        categories: ["llm"],
        notes: [
            "The same catalog, for humans, is at " +
            "https://anubisrouter.com/models.",
        ],
    },
    request: { method: "GET", path: "/v1/models" },
    input: { schema: { queryParams: z.object({}).strict() } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
