import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zResumeSandboxBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Resume Sandbox",
        summary: "Resume a paused Sandbox where it left off.",
        description:
            "Resume a paused Sandbox. The answer can come before it runs: " +
            "read it with /get-sandbox until it is SANDBOX_STATE_RUNNING.",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
    },
    endpoint: "/resume-sandbox",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/ResumeSandbox",
    },
    input: { schema: { body: zResumeSandboxBody } },
    resources: {
        uses: [{ id: "phron/sandbox", key: "$.body.sandboxId" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
