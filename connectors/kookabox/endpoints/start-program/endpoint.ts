import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBoxPathParams } from "../../schema/common.ts";
import { zStartProgramBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Start Program",
        summary: "Start a web server or a long job in a box.",
        description:
            "Start a program in the background and get its id at once. It " +
            "runs until it ends or its box stops, and stands still while the " +
            "box sleeps. Read its output with Read Program. A web server must listen on 0.0.0.0 to be " +
            "reachable at the box's preview link.",
        docsUrl: "https://docs.kookabox.dev/api-reference/programs/start",
        notes: [
            "A quiet program does not keep a box awake. After a sleep, programs " +
            "usually go on where they were, but not always. For an app that " +
            "must come back, use start_command in Create Box.",
            "A box runs 8 programs at a time.",
        ],
    },
    endpoint: "/start-program",
    request: { method: "POST", path: "/v1/boxes/{box_id}/programs" },
    input: {
        schema: { pathParams: zBoxPathParams, body: zStartProgramBody },
    },
    resources: {
        uses: [{ id: "kookabox/box", key: "$.pathParams.box_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
