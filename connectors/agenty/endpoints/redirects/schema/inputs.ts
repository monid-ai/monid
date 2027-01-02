import { z } from "zod";
import { navigationFields, zPageUrl } from "../../../schema/common.ts";

/** POST /redirects body — the vendor mirror (api.agenty.ai/openapi.json,
 *  2026-12-16), limited to the two fields the redirect tracer reads: it
 *  makes plain HTTP requests, so the browser options have no effect. */
export const zRedirectsBody = z.object({
    url: zPageUrl.describe(
        "The URL to start from, e.g. a short link or an old page address.",
    ),
    userAgent: navigationFields.userAgent.optional(),
}).strict();
