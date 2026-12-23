import { z } from "zod";
import { zHttpUrl } from "../../../schema/common.ts";

/** `POST /v1/session/{session_id}/navigate` body (NavigateRequest on main). */
export const zNavigateBody = z.object({
    url: zHttpUrl.describe(
        "The page to open, http or https, up to 4096 characters. Private, " +
            "loopback and link-local addresses answer 400.",
    ),
    tab_id: z.string().min(1).max(256).describe(
        "The tab to drive, from Tabs: List. Default: the newest tab. An " +
            "unknown id answers 404 No such tab.",
    ).optional(),
    expect_url: z.string().min(1).max(512).describe(
        "A regular expression the landed URL must match; otherwise the " +
            "result is status redirected_off_target with error " +
            "expect_url_mismatch. Without it, a deep link bounced to its " +
            "entry page is reported with error collapsed_to_entry.",
    ).optional(),
    context: z.string().min(1).max(128).describe(
        "Navigate an isolated browser context (its own cookie jar) by " +
            "name instead of the session's main tab; the same id Session " +
            "Request takes. Default 'default'. A session holds up to 32 " +
            "contexts.",
    ).optional(),
}).strict();
