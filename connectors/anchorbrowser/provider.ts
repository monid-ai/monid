import { defineProvider, presets } from "@shared/core";

/**
 * Anchor Browser — cloud browsers for AI agents. JSON over HTTP against
 * `https://api.anchorbrowser.io/v1` with the key in the `anchor-api-key`
 * header. The credential env var is therefore `ANCHORBROWSER_API_KEY`, the
 * same name Anchor's own SDKs read.
 *
 * Two endpoints, both complete inside one run, so nothing is left running on
 * the operator's account once the run settles:
 *   - `tools/fetch/webpage` (Web Unlocker): sessionless. One URL in, the
 *     rendered page out. Synchronous, declarative.
 *   - `tools/perform-web-task`: an AI agent completes a task in a browser.
 *     The lifecycle creates that browser itself, runs the task in it, ends
 *     it, and settles on the session's own `credits_used`.
 *
 * Verified live 2026-12-07 against a real key:
 *   Web Unlocker `https://example.com`        -> 200 text/html, 1.4 s
 *   Web Unlocker on an unresolvable host      -> 422 {"error":"Could not resolve host"}
 *   task in a session this connector created  -> async start, COMPLETED after
 *     4 polls, `steps: 2`, session `credits_used: "0.11016"` after DELETE
 *     (= 0.01 browser + 2 x 0.05 step + 11 s of browser time)
 *   unknown workflow id                        -> 404 {"error":"Workflow not found"}
 *
 * WHY ONLY THESE TWO. Everything else in Anchor's API is session-scoped or
 * account-scoped: sessions, profiles, identities, tasks, recordings. On a
 * hosted key those live in ONE operator account shared by every caller, so a
 * session id one caller receives could be listed, driven or ended by another
 * (`GET /v1/sessions/all/status` returns every session on the key). The two
 * endpoints here never hand a caller a session id, a CDP URL or a live-view
 * URL, and the web task's lifecycle ends its own browser before settling.
 *
 * BILLING LINES NOT MODELED (D29):
 *   - Anchor proxy data (8 credits per GB) and egress without the proxy
 *     (0.2 credits per GB). Neither endpoint turns on the proxy option, and
 *     no response reports bytes. Web Unlocker's flat price already includes
 *     its residential proxy. Egress on a web task settles through the
 *     vendor's own `credits_used` claim if it ever occurs.
 *   - Model tiers for AI steps (Light 0.01, Standard 0.05, High Performance
 *     0.10 per step). The web task input leaves out `agent`, `provider` and
 *     `model`, so every run uses Anchor's default model, which is Standard
 *     tier (`gpt-5.6-luna`, observed in the runs above).
 * Anchor publishes no machine-readable pricing surface, so there is no drift
 * suite. The pinned rates are guarded by `deno task test:live` and by the
 * per-run `usage.mismatch.derived` signal on the web task, which compares the
 * modeled lines against the session's own `credits_used` on every run.
 * Pricing: https://docs.anchorbrowser.io/pricing
 */
export default defineProvider({
    name: "anchorbrowser",
    meta: {
        displayName: "Anchor Browser",
        summary: "Cloud browsers for AI agents: unblock any page or hand a " +
            "browser task to an agent.",
        description: "Anchor runs stealth Chromium in the cloud for AI " +
            "agents. Two calls are available here. Web Unlocker returns the " +
            "fully rendered HTML of a URL, including pages behind " +
            "Cloudflare, DataDome, Akamai and other bot protection, through " +
            "a residential proxy with CAPTCHAs solved automatically, and " +
            "bills only when the page comes back. Perform Web Task gives a " +
            "plain-language task to an AI agent that drives a real browser " +
            "and returns the answer, optionally shaped by a JSON schema.",
        homepageUrl: "https://anchorbrowser.io",
        docsUrl: "https://docs.anchorbrowser.io",
        categories: ["web-scraping"],
    },
    auth: { inject: presets.auth.header("anchor-api-key") },
    request: { baseUrl: "https://api.anchorbrowser.io/v1" },
    usage: {
        /** One pool: Anchor's own credits. On every self-serve plan one
         *  credit is one US dollar (docs.anchorbrowser.io/pricing), but the
         *  conversion stays the hosted rate card's job, as with Firecrawl. */
        credits: { default: { label: "Anchor credits" } },
    },
    output: {
        /** Anchor answers errors in three shapes (verified live and in the
         *  API's own errors page): `{"error":"<message>"}` for most
         *  failures, `{"error":{"code":429,"message":"<message>"}}` for
         *  rate limits, and `{"message":"<message>"}` for a missing key.
         *  Vendor non-2xx is DATA — the engine zero-bills it. */
        fromError: ({ data, utils }) => {
            const error = utils.json.optionalGet(data.output, "$.error");
            const nested = error !== null && typeof error === "object"
                ? utils.json.optionalGet(data.output, "$.error.message")
                : undefined;
            const bare = utils.json.optionalGet(data.output, "$.message");
            const message = typeof error === "string" && error !== ""
                ? error
                : typeof nested === "string" && nested !== ""
                ? nested
                : typeof bare === "string" && bare !== ""
                ? bare
                : typeof data.output === "string" && data.output !== ""
                ? data.output
                : "Anchor Browser API error";
            return { message, raw: data.output };
        },
    },
});
