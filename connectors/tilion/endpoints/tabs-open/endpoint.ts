import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTabsOpenBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Tabs: Open - `POST /v1/session/{session_id}/tabs` (201). The native path
 * is shared with Tabs: List (GET), so the identity is declared:
 * `/session/{session_id}/tabs/open`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Tabs: Open",
        summary:
            "Open a new tab in the session, optionally at a URL; returns its tab_id.",
        description: "Open another tab in a browser session, blank or at a " +
            "URL, and get its tab_id, index, url and title back (201). Aim " +
            "later Navigate calls at it with tab_id; the first tab stays " +
            "where it was. Each tab is a real renderer in a fixed-size " +
            "browser, so a session has a tab limit (max on Tabs: List, 15 " +
            "today); at the cap the call answers 429 tab_limit. Send {} for " +
            "a blank tab.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "502 tab_navigation_failed: the URL could not be opened; the " +
            "tab is closed again and nothing is charged.",
        ],
    },
    endpoint: "/session/{session_id}/tabs/open",
    request: { method: "POST", path: "/session/{session_id}/tabs" },
    input: { schema: { pathParams: zSessionPathParams, body: zTabsOpenBody } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
