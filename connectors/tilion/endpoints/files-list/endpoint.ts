import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFilesListPathParams } from "./schema/inputs.ts";

/**
 * Files: List / Delete - represented by LIST (`GET
 * /v1/session/{session_id}/files`). The sibling DELETE (one file with
 * `DELETE .../files/{path}`, or the whole folder with `DELETE .../files`)
 * shares the path and is a later addition; noted here so the row's delete
 * half is visible. Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Files: List",
        summary: "List the files uploaded to the session browser's machine.",
        description: "List the files written to the session's upload folder: " +
            "dir and files with name, path, size, modified (epoch seconds) " +
            "and in_progress. Pair it with the CDP command " +
            "DOM.setFileInputFiles (attach to a file input). Free.",
        docsUrl: "https://docs.tilion.dev/sessions/files",
        categories: ["browser-automation"],
    },
    request: { method: "GET", path: "/session/{session_id}/files" },
    input: { schema: { pathParams: zFilesListPathParams } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
