import { z } from "zod";
import { navigationFields, zPageUrl } from "../../../schema/common.ts";

/** POST /content body — the vendor mirror (api.agenty.ai/openapi.json,
 *  2026-12-16). The vendor also takes raw `html` instead of `url`; this
 *  connector fetches pages, so `url` is the target. */
export const zContentBody = z.object({
    url: zPageUrl,
    waitFor: navigationFields.waitFor.optional(),
    goToOptions: navigationFields.goToOptions.optional(),
    userAgent: navigationFields.userAgent.optional(),
    viewport: navigationFields.viewport.optional(),
    proxy: navigationFields.proxy.optional(),
}).strict();
