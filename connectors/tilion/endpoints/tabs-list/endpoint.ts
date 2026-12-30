import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTabsListPathParams } from "./schema/inputs.ts";

/** Tabs: List - `GET /v1/session/{session_id}/tabs`, oldest first. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Tabs: List",
        summary:
            "List the session's open tabs (tab_id, url, title) and its tab limit.",
        description: "List every open tab of a browser session, oldest " +
            "first: tab_id (what Navigate, Screenshot beside a client and " +
            "Tabs: Close take), index, url and title, plus count and the " +
            "session's tab limit max (do not hardcode it). Free; does not " +
            "reset the idle clock.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
    },
    request: { method: "GET", path: "/session/{session_id}/tabs" },
    input: { schema: { pathParams: zTabsListPathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
