import { z } from "zod";
import { zSessionId } from "../../../schema/common.ts";

/** `PUT /v1/session/{session_id}/files/{path}` path parameters. */
export const zFilesUploadPathParams = z.object({
    session_id: zSessionId,
    path: z.string().min(1).max(1024).describe(
        "The upload path relative to the session's upload folder; may have " +
            "subdirectories. An existing file is replaced.",
    ),
}).strict();

/**
 * The upload body. The live route takes the RAW file as the request body
 * (curl -T, a stream up to 200 MB). Monid's engine sends `input.body` as
 * JSON, so a raw byte stream does not fit its transport: this schema
 * carries the content as a base64 string for catalog completeness, and
 * the endpoint notes flag that byte-exact streaming needs the host relay
 * or a CDP client. See the endpoint file.
 */
export const zFilesUploadBody = z.object({
    content_base64: z.string().min(1).describe(
        "The file's bytes, base64-encoded. NOTE: the live route expects a " +
            "raw body stream; see the endpoint's transport note.",
    ),
}).strict();
