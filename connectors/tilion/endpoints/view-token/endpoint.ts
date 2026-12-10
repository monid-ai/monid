import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zViewTokenBody, zViewTokenPathParams } from "./schema/inputs.ts";

/**
 * Live View Token - `POST /v1/session/{session_id}/view-token`: a
 * short-lived token and live-view URL to watch and drive a session in a
 * browser. Free. The token is bound to one session and the account, so it
 * is safe to hand to a front end; the API key never appears in a URL.
 */
export default defineEndpoint({
    meta: {
        displayName: "Live View Token",
        summary:
            "Mint a short-lived token and live-view URL to watch and drive a session in a browser.",
        description: "Mint a view token (1800 s, reusable until then) and a " +
            "live_view_url (a path to prefix with https://back.tilion.dev) " +
            "for a browser session. Open the URL to watch the session as an " +
            "interactive JPEG screencast and drive it with mouse and " +
            "keyboard; the same token opens the live and webrtc WebSocket " +
            "streams. Safe to hand to a front end: it grants one session " +
            "only and never carries the API key. Free; streamed bytes bill " +
            "as egress.",
        docsUrl: "https://docs.tilion.dev/sessions/live-view",
        categories: ["browser-automation"],
    },
    request: { method: "POST", path: "/session/{session_id}/view-token" },
    input: {
        schema: { pathParams: zViewTokenPathParams, body: zViewTokenBody },
    },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
