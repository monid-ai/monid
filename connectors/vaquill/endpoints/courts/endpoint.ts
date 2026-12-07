import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "List US Courts",
        summary: "The courts held, and their coverage.",
        description:
            "Courts with name, level, system and state. `include=coverage` adds what is held for each. Free.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/courts" },
    input: { schema: { queryParams: zInput } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
