import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRunCommandBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Run Command",
        summary: "Run a shell command in a running Sandbox.",
        description:
            "Run a shell command line under /bin/sh in a running Sandbox and " +
            "get its exit code, stdout and stderr (the last 256 KiB of each).",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
        notes: [
            "A paused Sandbox refuses the call; resume it first.",
            "For longer work, start it in the background with its output in a " +
            "file, and read the file later.",
        ],
    },
    endpoint: "/run-command",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/RunSandboxCommand",
    },
    input: { schema: { body: zRunCommandBody } },
    resources: {
        uses: [{ id: "phron/sandbox", key: "$.body.sandboxId" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
