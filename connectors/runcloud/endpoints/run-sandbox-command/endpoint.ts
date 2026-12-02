import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSandboxPathParams } from "../../schema/common.ts";
import { zRunCommandBody } from "./schema/inputs.ts";

/**
 * /run-sandbox-command — run one command in an owned sandbox and wait for it
 * (`POST /run-cloud/sandboxes/{sandboxId}/exec`), a USES binding: each
 * success marks a reconcile tick.
 *
 * One request holds the whole command, and the edge in front of the API
 * ends a request near 100 s, so the command timeout is 60 s by default
 * and at most 90 s here (the vendor allows a day).
 */
const shape = zRunCommandBody.shape;
export const zRunCommandBinding = zRunCommandBody.extend({
    timeout_seconds: shape.timeout_seconds.unwrap().max(90).describe(
        "Kill the command after this many seconds (default 60, at most " +
            "90). A killed command answers exit_code -1.",
    ).default(60),
});

export default defineEndpoint({
    meta: {
        displayName: "Run Command in Sandbox",
        summary:
            "Run a command in one of your sandboxes and get its exit code, stdout and stderr.",
        description: "Run one command in one of YOUR running sandboxes and " +
            "wait for it to end. Returns `exit_code`, `stdout` and `stderr` " +
            "as text. A non-zero exit code is a normal result, not an " +
            "error. Commands run as root, in / unless you pass `cwd`, and " +
            "files and processes they leave stay in the sandbox for the " +
            "next command. For text files this is also the simplest way to " +
            "read and write them (`cat`, heredocs); use /read-sandbox-file and " +
            "/write-sandbox-file for binary or large files.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
        categories: ["code-execution"],
        notes: [
            "`cmd` is an argv array, not a shell line: wrap pipes and `&&` " +
            'in ["bash", "-lc", "..."].',
            "A command that outlives its timeout is killed and answers " +
            "exit_code -1 with a `guestagent: timeout` line in stderr.",
            "Output is cut at 4 MiB of stdout and about 1 MiB of stderr; " +
            "write large output to a file and read it with /read-sandbox-file.",
            "For work longer than 90 seconds, start it in the background " +
            "(`nohup ... > /tmp/log 2>&1 &`) and check on it with later " +
            "commands.",
        ],
    },
    endpoint: "/run-sandbox-command",
    request: {
        method: "POST",
        path: "/run-cloud/sandboxes/{sandboxId}/exec",
    },
    input: {
        schema: { pathParams: zSandboxPathParams, body: zRunCommandBinding },
    },
    timeouts: { requestMs: 100_000, runMs: 110_000 },
    resources: {
        uses: [{
            id: "runcloud/sandbox",
            key: "$.pathParams.sandboxId",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
