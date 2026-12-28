import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFilesUploadBody, zFilesUploadPathParams } from "./schema/inputs.ts";

/**
 * Files: Upload - `PUT /v1/session/{session_id}/files/{path}`: write a file
 * to the session's machine (up to 200 MB) so a CDP client can attach it to
 * a file input with DOM.setFileInputFiles. Free.
 *
 * TRANSPORT MISMATCH (owner note): the live route takes the RAW file as
 * the request body (curl -T, a chunked or sized stream), exempt from the
 * 4 MB body cap of other routes. Monid's engine JSON-encodes `input.body`
 * and sends `content-type: application/json`, so it CANNOT stream a raw
 * file as the vendor expects. This def documents the route and takes the
 * content as base64 for catalog completeness; a working upload needs the
 * host relay to send the raw body (or the caller to upload through a CDP
 * client). Flagged as a model-fit item for the owner.
 */
export default defineEndpoint({
    meta: {
        displayName: "Files: Upload",
        summary:
            "Write a file to the session browser's machine for a file input (byte streaming is a host-transport limitation).",
        description: "Write a file to the session's machine at a path " +
            "relative to the upload folder, so a CDP client can hand it to " +
            "DOM.setFileInputFiles. Returns the absolute path and the byte " +
            "size. The file lives in the session's memory and ends with the " +
            "session. See the transport note: the live route streams a raw " +
            "body, which this connector cannot send over its JSON transport " +
            "yet.",
        docsUrl: "https://docs.tilion.dev/sessions/files",
        categories: ["browser-automation"],
        notes: [
            "The live route expects the raw file as the request body; " +
            "Monid's JSON transport cannot stream it, so this endpoint is " +
            "defined for completeness and needs host support before it " +
            "uploads real bytes.",
            "On only where the deployment sets TILION_SESSION_FILES_ENABLED " +
            "and only on a session created after that release; an older one " +
            "answers 409 unavailable or 501 unsupported.",
        ],
    },
    request: { method: "PUT", path: "/session/{session_id}/files/{path}" },
    input: {
        schema: { pathParams: zFilesUploadPathParams, body: zFilesUploadBody },
    },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
