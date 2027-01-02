import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGetSandboxBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Sandbox",
        summary: "Read a Sandbox's state, size and cost.",
        description:
            "Read one Sandbox you own: its state, size, lifetime and what it " +
            "has cost so far.",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
    },
    endpoint: "/get-sandbox",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/GetSandbox",
    },
    input: { schema: { body: zGetSandboxBody } },
    resources: {
        reads: [{ id: "phron/sandbox", key: "$.body.sandboxId" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
