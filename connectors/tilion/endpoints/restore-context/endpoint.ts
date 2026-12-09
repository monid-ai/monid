import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRestoreContextBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Restore Auth State - `POST /v1/session/{session_id}/context`. The native
 * path is shared with Export Auth State (GET), so the identity is
 * declared: `/session/{session_id}/context/restore`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Restore Auth State",
        summary:
            "Restore a stored auth state (cookies and storage) into a live session, then optionally navigate.",
        description: "Restore an exported auth state into a live browser " +
            "session: cookies are applied before the optional navigation, " +
            "so the very first request is already authenticated. Pass the " +
            "context object from Export Auth State (or a subset such as " +
            "{cookies: [...]}) and optionally a url to navigate to. Returns " +
            "applied (the counts of cookies, localStorage and " +
            "sessionStorage that really landed, so a zero tells you the " +
            "origin refused the state) and final_url.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "One of url or context.url is required and must be an http(s) " +
            "origin; neither answers 400 context requires an HTTP(S) origin.",
            "A restore with url drives the session; without url the call is " +
            "free of browser time but still runs through the session.",
        ],
    },
    endpoint: "/session/{session_id}/context/restore",
    request: { method: "POST", path: "/session/{session_id}/context" },
    input: {
        schema: { pathParams: zSessionPathParams, body: zRestoreContextBody },
    },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
