import { z } from "zod";
import { zHttpUrl } from "../../../schema/common.ts";

/** `POST /v1/session/{session_id}/files/fetch` body. */
export const zFilesFetchBody = z.object({
    url: zHttpUrl.describe(
        "The file to download, http or https, up to 4096 characters. " +
            "Fetched by the page itself, with the session's cookies and " +
            "TLS, so files behind a login work.",
    ),
    max_bytes: z.number().int().min(1).describe(
        "Accept at most this many bytes (below the 32 MiB cap); a larger " +
            "file answers 413 too_large.",
    ).optional(),
}).strict();
