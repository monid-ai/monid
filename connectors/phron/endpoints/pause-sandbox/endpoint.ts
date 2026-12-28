import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zPauseSandboxBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Pause Sandbox",
        summary: "Pause a Sandbox, keeping memory, processes and files.",
        description:
            "Pause a running Sandbox. Memory, running processes and files are " +
            "normally kept. Connections end. Billed for the kept state only.",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
    },
    endpoint: "/pause-sandbox",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/PauseSandbox",
    },
    input: { schema: { body: zPauseSandboxBody } },
    resources: {
        uses: [{ id: "phron/sandbox", key: "$.body.sandboxId" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
