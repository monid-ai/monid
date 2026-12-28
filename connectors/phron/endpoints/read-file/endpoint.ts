import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zReadFileBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Read File",
        summary: "Read a file from a running Sandbox.",
        description:
            "Read one file of a running Sandbox, at most 1 MiB a call. Text " +
            "comes back in `text`, other content base64 in `data`.",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
    },
    endpoint: "/read-file",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/ReadSandboxFile",
    },
    input: { schema: { body: zReadFileBody } },
    resources: {
        uses: [{ id: "phron/sandbox", key: "$.body.sandboxId" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
