import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zViewportBody } from "./schema/inputs.ts";

/**
 * Resize Viewport - `POST /v1/session/{session_id}/viewport`.
 *
 * DISABLED - DO NOT LIST ON MONID YET. The file is named
 * `endpoint.disabled.ts`, not `endpoint.ts`, so the connector loader does
 * NOT compile it into the bundle; it stays here, typechecked, so the day
 * the defect is fixed it is one rename away from live.
 *
 * DEFECT (measured on prod back.tilion.dev, 2026-12-07, team key): the
 * call answers 200 with the applied width and height, but it relaunches
 * Chrome on a new debugger URL and the session is UNDRIVABLE afterwards -
 * navigate, request, context, screenshot and save-auth all failed on 7 of
 * 7 sessions right after a viewport call (observation_unavailable /
 * CDPDisconnectedError, ssrf_guard_unavailable, context read
 * failed, screenshot failed). Listing it would hand an agent a
 * call that silently breaks its own session. Re-enable (rename to
 * endpoint.ts) once a viewport resize leaves the session drivable.
 */
export default defineEndpoint({
    meta: {
        displayName: "Resize Viewport",
        summary:
            "Resize the session's browser viewport (DISABLED: breaks the session on prod today).",
        description: "Resize the live browser viewport to width x height in " +
            "CSS pixels. The guest relaunches the persona fitted to that " +
            "size so the window stays coherent. DISABLED until a prod " +
            "defect is fixed: see the file comment.",
        docsUrl: "https://docs.tilion.dev/sessions/sessions",
        categories: ["browser-automation"],
    },
    request: { method: "POST", path: "/session/{session_id}/viewport" },
    input: { schema: { body: zViewportBody } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
