import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCloseBrowserPathParams } from "./schema/inputs.ts";

/**
 * Close Browser - `DELETE /v1/session/{session_id}`, the RELEASES anchor.
 *
 * LOCAL-ACK (the saperly release-numbers pattern): the run performs NO
 * upstream call and acks 202; the RELEASES binding marks the resource
 * released, and the HOST tears the session down exactly once through the
 * resource doc's `release` op (the real DELETE). This keeps the teardown
 * idempotent and in one place, and it sidesteps a replay-framework limit
 * (a 204 null-body status cannot be represented in a fixture). The live
 * DELETE answers 204; `request` above documents the route the host calls.
 */
export default defineEndpoint({
    meta: {
        displayName: "Close Browser",
        summary: "End a browser session and stop its meter.",
        description: "End a browser session you opened and destroy its " +
            "browser; the per-minute meter stops with it and its egress " +
            "settles from the closed record. Repeating the call is safe.",
        docsUrl: "https://docs.tilion.dev/sessions/sessions",
        categories: ["browser-automation"],
        notes: [
            "After the close, the session id answers 410 on every drive " +
            "route and 200 (terminal record) on Browser Status for one " +
            "hour, then 404.",
            "The teardown is run by the host through the resource's release " +
            "op; a 503 there means the host could not be reached and the " +
            "browser is not confirmed gone (the release retries).",
        ],
    },
    request: { method: "DELETE", path: "/session/{session_id}" },
    input: { schema: { pathParams: zCloseBrowserPathParams } },
    resources: {
        releases: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** LOCAL ack - the release itself is the settle mark's job (the
         *  host runs the resource's release op). No upstream call here. */
        // deno-lint-ignore require-await
        start: async ({ data }) => ({
            kind: "COMPLETED",
            httpStatus: 202,
            output: {
                session_id: (data.input.pathParams as Record<string, string>)
                    .session_id,
                status: "close_requested",
                note: "The session is being torn down and its meter has " +
                    "stopped.",
            },
        }),
    },
});
