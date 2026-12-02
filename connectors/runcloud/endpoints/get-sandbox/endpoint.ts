import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSandboxPathParams } from "../../schema/common.ts";

/**
 * /get-sandbox — read one owned sandbox live
 * (`GET /run-cloud/sandboxes/{sandboxId}`), a READS binding.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Sandbox",
        summary: "Read one of your sandboxes: state, size, image and timeout.",
        description: "Read one of YOUR sandboxes as run.cloud sees it now: " +
            "`state` (`running`, `destroying`, `destroyed`, ...), `image`, " +
            "reserved CPU (`milli_cpu`) and memory (`mem_mb`), disk, " +
            "`timeout_seconds`, `created_at`, `last_active_at`, " +
            "`cpu_used_usec` and `tags`. Use it to check that a sandbox " +
            "still runs before /run-sandbox-command.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
        categories: ["code-execution"],
    },
    endpoint: "/get-sandbox",
    request: { method: "GET", path: "/run-cloud/sandboxes/{sandboxId}" },
    input: { schema: { pathParams: zSandboxPathParams } },
    resources: {
        reads: [{
            id: "runcloud/sandbox",
            key: "$.pathParams.sandboxId",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
