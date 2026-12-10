import { z } from "zod";
import { zHttpUrl } from "../../../schema/common.ts";

/** `POST /v1/session/{session_id}/request` body (BrowserRequestRequest on
 *  main). `parallel[]` from the spec is not a field on main. */
export const zSessionRequestBody = z.object({
    url: zHttpUrl.describe(
        "The target URL, http or https, up to 8192 characters. Private, " +
            "loopback and cloud-metadata addresses answer 400.",
    ),
    method: z.enum(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
        .describe("HTTP method. Default GET.").optional(),
    headers: z.record(z.string(), z.string()).describe(
        "Caller headers, merged over the browser's own. The browser still " +
            "sends the forbidden ones (User-Agent, Cookie, Origin, Referer, " +
            "sec-ch-*, Sec-Fetch-*); set those through the page.",
    ).optional(),
    body: z.string().max(16 * 1024 * 1024).describe(
        "The request body as text or base64 (see bodyEncoding). Ignored " +
            "for GET and HEAD.",
    ).optional(),
    bodyEncoding: z.enum(["text", "base64"]).describe(
        "How body is encoded: 'text' (default) or 'base64' for binary.",
    ).optional(),
    context: z.string().min(1).max(128).describe(
        "Run the request in an isolated browser context (its own cookie " +
            "jar) by name. Default 'default'.",
    ).optional(),
    cacheBypass: z.boolean().describe(
        "Skip the browser's HTTP cache for this request. Default false.",
    ).optional(),
    followRedirects: z.boolean().describe(
        "Follow redirects. Default true; false returns the redirect " +
            "response as the browser reports it.",
    ).optional(),
    timeoutMs: z.number().int().min(100).max(60000).describe(
        "Per-request deadline in ms (100 to 60000). Default 30000.",
    ).optional(),
    maxBytes: z.number().int().min(1).describe(
        "Response-size cap in bytes, at most 10 MiB; a larger response " +
            "answers 413.",
    ).optional(),
}).strict();
