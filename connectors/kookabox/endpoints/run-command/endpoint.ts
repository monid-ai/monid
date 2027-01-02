import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zBoxPathParams } from "../../schema/common.ts";
import { zRunCommandBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Run Command",
        summary: "Run a shell command in a box and get its output.",
        description:
            "Run a shell command in a box, wait for it to end, and get its " +
            "exit code, stdout and stderr. Wakes a sleeping box. A command " +
            "that fails still answers 200: check `exit_code`. For a web " +
            "server or anything longer than 90 seconds, use Start Program.",
        docsUrl: "https://docs.kookabox.dev/api-reference/boxes/exec",
    },
    endpoint: "/run-command",
    request: { method: "POST", path: "/v1/boxes/{box_id}/exec" },
    input: {
        schema: {
            pathParams: zBoxPathParams,
            // the whole answer comes at the end, and a connection that is
            // silent for longer can be cut on the way
            body: zRunCommandBody.extend({
                timeout_seconds: zRunCommandBody.shape.timeout_seconds.unwrap()
                    .max(90).default(60),
            }),
        },
    },
    timeouts: { requestMs: 110_000, runMs: 120_000 },
    resources: {
        uses: [{ id: "kookabox/box", key: "$.pathParams.box_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    output: {
        fromResponse: ({ data, utils }) => {
            // a failure after KookaBox began its answer comes with a 200 and
            // without an exit code
            if (
                utils.json.optionalNum(data.output, "$.exit_code") === undefined
            ) {
                throw new Error("kookabox did not finish the command");
            }
            return data.output as Json;
        },
    },
});
