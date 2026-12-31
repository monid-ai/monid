import { z } from "zod";
import {
    zFilesUrl,
    zHtml,
    zSiteId,
    zUpdateFiles,
} from "../../../schema/common.ts";

/** One change a call: Kavela answers 400 to none or several. */
export const zUpdateBody = z.strictObject({
    siteId: zSiteId,
    html: zHtml.optional(),
    files: zUpdateFiles.optional(),
    filesUrl: zFilesUrl.optional(),
    rollbackVersion: z.int().min(1).optional().describe(
        "Put this earlier version back online.",
    ),
    offline: z.literal(true).optional().describe("Take the page offline."),
    online: z.literal(true).optional().describe(
        "Put a page taken offline back as it was.",
    ),
    dropSavedFields: z.literal(true).optional().describe(
        "With files: publish even though kapp.json drops fields that hold data.",
    ),
});
