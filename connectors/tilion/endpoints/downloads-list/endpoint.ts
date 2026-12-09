import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDownloadsListPathParams } from "./schema/inputs.ts";

/** Downloads: List - `GET /v1/session/{session_id}/downloads`. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Downloads: List",
        summary: "List the files in the session browser's download folder.",
        description: "List what the session's browser has downloaded, " +
            "including downloads started by a click, whether or not a CDP " +
            "client is connected: dir and files with name, size, modified " +
            "(epoch seconds) and in_progress (true while Chrome is still " +
            "writing a .crdownload file - poll until the final name " +
            "appears). Fetch a finished file with Downloads: Get. Free.",
        docsUrl: "https://docs.tilion.dev/sessions/files",
        categories: ["browser-automation"],
    },
    request: { method: "GET", path: "/session/{session_id}/downloads" },
    input: { schema: { pathParams: zDownloadsListPathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
