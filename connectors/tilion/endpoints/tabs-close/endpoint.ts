import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTabsClosePathParams } from "./schema/inputs.ts";

/** Tabs: Close - `DELETE /v1/session/{session_id}/tabs/{tab_id}` (204). */
export default defineEndpoint({
    meta: {
        displayName: "Tabs: Close",
        summary: "Close one tab of the session.",
        description: "Close one tab of a browser session by tab_id; answers " +
            "204 with no body. The last tab cannot be closed (409 " +
            "last_tab) because a session with no tab cannot be driven: " +
            "close the session instead. An unknown or already closed tab " +
            "answers 404 No such tab.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
    },
    request: { method: "DELETE", path: "/session/{session_id}/tabs/{tab_id}" },
    input: { schema: { pathParams: zTabsClosePathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
