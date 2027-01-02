import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListTemplatesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "List Sandbox Templates",
        summary: "The templates a Sandbox can be created from.",
        description:
            "List the templates a Sandbox can start from, with their ids. " +
            "The ready templates named base, code and agent suit most work; " +
            "computer is the Devbox template.",
        docsUrl:
            "https://phron.net/docs/sandboxes/api-reference/sandbox-service/",
    },
    endpoint: "/list-templates",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/ListSandboxTemplates",
    },
    input: { schema: { body: zListTemplatesBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
