import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zExportContextPathParams } from "./schema/inputs.ts";

/**
 * Export Auth State - `GET /v1/session/{session_id}/context`: the current
 * tab's cookies, localStorage and sessionStorage as JSON to store and
 * replay. Free. The blob holds REAL cookie values: store it encrypted.
 */
export default defineEndpoint({
    meta: {
        displayName: "Export Auth State",
        summary:
            "Export the current tab's cookies and storage as JSON to replay in a later session.",
        description: "Export the auth state of the session's current tab - " +
            "cookies (with their real values), localStorage and " +
            "sessionStorage - as a JSON blob you store yourself and hand " +
            "back with Restore Auth State on a later session to skip a " +
            "login. Returns context (url, cookies, localStorage, " +
            "sessionStorage) and a cookie count. Free.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "The blob contains real cookie values - store it encrypted and " +
            "never log it.",
            "409 no_tab when the session has no open page: navigate first.",
        ],
    },
    request: { method: "GET", path: "/session/{session_id}/context" },
    input: { schema: { pathParams: zExportContextPathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
