import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWriteFilesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Write Files",
        summary: "Write files into a running Sandbox.",
        description:
            "Write up to 2,000 files into a running Sandbox in one call. A file " +
            "that exists is replaced and missing folders are made.",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
        notes: ["One call takes a request of at most 4 MiB."],
    },
    endpoint: "/write-files",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/WriteSandboxFiles",
    },
    input: { schema: { body: zWriteFilesBody } },
    resources: {
        uses: [{ id: "phron/sandbox", key: "$.body.sandboxId" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
