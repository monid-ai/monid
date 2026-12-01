import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSandboxPathParams } from "../../schema/common.ts";

/**
 * /destroy-sandbox — destroy an owned sandbox NOW
 * (`DELETE /run-cloud/sandboxes/{sandboxId}`), the RELEASES anchor.
 *
 * A sandbox meters until it is destroyed, so the run itself issues the
 * DELETE and the meter stops at once. The success settle still emits the
 * `releases` mark: the host stops tracking the sandbox and runs
 * `lifecycle.release`, which is idempotent against a sandbox already
 * gone, then reads the final cost.
 */
export default defineEndpoint({
    meta: {
        displayName: "Destroy Sandbox",
        summary: "Destroy one of your sandboxes now; billing stops.",
        description: "Destroy one of YOUR sandboxes. Billing stops at once, " +
            "the sandbox and every file in it are gone, and the sandboxId " +
            "stops working for commands and files. Answers 202 with the " +
            "sandbox in state `destroying`, or 204 when it has already " +
            "ended. Call it whenever you are done; sandboxes are also " +
            "destroyed on their own at their timeout.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
        categories: ["code-execution"],
    },
    endpoint: "/destroy-sandbox",
    request: { method: "DELETE", path: "/run-cloud/sandboxes/{sandboxId}" },
    input: { schema: { pathParams: zSandboxPathParams } },
    resources: {
        releases: [{
            id: "runcloud/sandbox",
            key: "$.pathParams.sandboxId",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
