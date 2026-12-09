import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSolveBody } from "./schema/inputs.ts";

/**
 * Solve Challenge - `POST /v1/solve`: clear whatever is blocking the page
 * the session is on (hCaptcha, reCAPTCHA v2 and v3, Turnstile, a
 * Cloudflare interstitial, a DataDome block). FREE: CAPTCHA solves are
 * unlimited on Tilion's standard pricing (owner decision 2026-12-07).
 */
export default defineEndpoint({
    meta: {
        displayName: "Solve Challenge",
        summary:
            "Clear a captcha or interstitial blocking the session's current page.",
        description: "Clear whatever is blocking the page a session is on - " +
            "hCaptcha, reCAPTCHA v2 and v3, Turnstile, a Cloudflare " +
            "interstitial or a DataDome block - without naming the wall. " +
            "Call it after Navigate or Act hit a challenge and carry on " +
            "with the same session: the clearance stays on the tab that " +
            "earned it. Returns solved (a solver ran and the wall is " +
            "verified gone), already_clear (nothing to solve), kind, " +
            "reason, elapsed_ms and timeout_s. Decide on solved and " +
            "already_clear, not on kind. Free: solves are unlimited.",
        docsUrl: "https://docs.tilion.dev/reading/inspect-solve",
        categories: ["browser-automation"],
        notes: [
            "Free: CAPTCHA solves are unlimited on Tilion's standard " +
            "pricing; only the session's browser minutes and egress bill.",
            "402 when the balance cannot cover one solve; a deadline " +
            "answers solved false, reason 'deadline', session_kept true.",
            "For an IP-tied block prefer rotating the exit or a residential " +
            "session; this clears widget and interstitial walls.",
        ],
    },
    request: { method: "POST", path: "/solve" },
    input: { schema: { body: zSolveBody } },
    timeouts: { requestMs: 60_000, runMs: 65_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.body.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
