import { z } from "zod";
import { zHttpUrl, zSessionId } from "../../../schema/common.ts";

/** `POST /v1/solve` body (SolveRequest on main). async_mode (job polling)
 *  is a later phase and left out; kind is accepted as a hint. */
export const zSolveBody = z.object({
    session_id: zSessionId,
    url: zHttpUrl.describe(
        "Navigate here first. Omit to solve whatever the session is " +
            "already on; a session with no open tab then needs a url.",
    ).optional(),
    kind: z.enum([
        "hcaptcha",
        "recaptcha_v2",
        "recaptcha_v3",
        "turnstile",
        "cloudflare_interstitial",
        "auto",
    ]).describe(
        "A hint for the challenge family. Omit (or 'auto') to let the page " +
            "be probed, which is what you want unless the widget is one the " +
            "probe cannot see.",
    ).optional(),
    timeout: z.number().min(1).max(300).describe(
        "Seconds to spend, navigation included (1 to 300). Default 45. A " +
            "synchronous call lowers anything above 50 to 50 and reports it " +
            "as timeout_clamped.",
    ).optional(),
}).strict();
