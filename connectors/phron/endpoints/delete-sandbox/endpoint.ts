import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDeleteSandboxBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Delete Sandbox",
        summary: "Delete a Sandbox and everything in it.",
        description:
            "Delete a Sandbox you own, running or paused. Its memory and files " +
            "are gone and its billing stops.",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
    },
    endpoint: "/delete-sandbox",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/DeleteSandbox",
    },
    input: { schema: { body: zDeleteSandboxBody } },
    resources: {
        releases: [{ id: "phron/sandbox", key: "$.body.sandboxId" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
