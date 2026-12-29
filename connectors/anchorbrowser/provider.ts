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
 * and again 2026-12-29:
 *   a second DELETE on an ended session        -> 200, as the first
 *   a session ended while its agent worked     -> the receipt bills the steps
 *     taken, and the workflow reads COMPLETED with `result.status: "error"`
 *   a wrong key                                -> 401 {"error":"Invalid API Key"}
 *
 * WHY ONLY THESE TWO. Everything else in Anchor's API is session-scoped or
 * account-scoped: sessions, profiles, identities, tasks, recordings. On a
 * hosted key those live in ONE operator account shared by every caller, so a
 * session id one caller receives could be listed, driven or ended by another
 * (`GET /v1/sessions/all/status` returns every session on the key). The two
 * endpoints here never hand a caller a session id, a CDP URL or a live-view
 * URL, and the web task's lifecycle ends its own browser before settling.
 *
 * THE OPERATOR'S ACCOUNT STAYS PRIVATE. One key serves every caller, so an
 * answer about the key or its account describes the operator, not the
 * caller: relayed, it would tell an agent to top up a wallet that is not
 * its user's. `output.fromError` answers those with a neutral
 * `provider_unavailable` and no `raw`. Errors about the call or its target
 * (a host that does not resolve, an invalid field) pass through. The bodies
 * are the ones Anchor documents (docs.anchorbrowser.io/errors).
 *
 * BILLING LINES NOT MODELED (D29):
 *   - Data transfer: Anchor proxy data (8 credits per GB) and egress
 *     without the proxy (0.2 credit per GB). Web Unlocker's flat price
 *     includes its residential proxy. A web task's browser runs without
 *     the proxy, so every page it loads is egress: the session's
 *     `credits_used` carries it and settles it as the vendor's claim, but
 *     no response reports bytes, so no line can count it and the estimate
 *     does not hold it (about 0.001 credit for a task that loads a few
 *     pages, recorded 2026-12-29).
 *   - Model tiers for AI steps (Light 0.01, Standard 0.05, High Performance
 *     0.10 per step). The web task input leaves out `agent`, `provider` and
 *     `model`, so every run uses Anchor's default model, which is Standard
 *     tier (`gpt-5.6-luna`, observed in the runs above).
 * Anchor publishes no machine-readable pricing surface, so there is no drift
 * suite. The pinned rates are guarded by `deno task test:live` and by the
 * per-run `usage.mismatch.derived` signal on the web task, which reports the
 * modeled lines beside the session's own `credits_used` on every run. The
 * two differ on every run by the data transfer and by the receipt's
 * rounding, so the signal to watch is its size: a step or browser price
 * that moved shows as hundredths of a credit, not thousandths.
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
        notes: [
            "`provider_unavailable` means Anchor had no capacity for the " +
            "call or the service is unavailable, not that the request is " +
            "wrong: retry later. Not charged.",
        ],
        homepageUrl: "https://anchorbrowser.io",
        docsUrl: "https://docs.anchorbrowser.io",
        categories: ["browser-automation", "web-scraping"],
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
        /** Anchor answers errors in three shapes (docs.anchorbrowser.io/
         *  errors): `{"error":"<message>"}` for most failures,
         *  `{"error":{"code":429,"message":"<message>"}}` for rate limits
         *  and unknown routes, and `{"message":"<message>"}` for a missing
         *  key. Vendor non-2xx is DATA — the engine zero-bills it.
         *
         *  `fromError` does not receive the HTTP status, so the answers
         *  about the operator's key and account are matched on Anchor's
         *  documented wording. Each phrase carries a space, so a URL quoted
         *  in an error about the call cannot match.
         *    - no capacity on the shared key (429): the browser limit
         *      ("Project ID exceeded browser quota"), the session creation
         *      rate and the per-key request rate.
         *    - the key or the account (401, 402, 403): a missing or wrong
         *      key, "Insufficient credits balance", "Project cost limit
         *      reached", "User is locked".
         *
         *  One answer has no vendor wording to match. A web task Anchor
         *  refused at submit, whose browser could not be ended at once, is
         *  answered after the browser ended, and the run state kept only
         *  the refusal's status. The lifecycle puts that status in the
         *  body as `refused`, and it is classified the same way. */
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
            const said = message.toLowerCase();
            const refused = utils.json.optionalGet(data.output, "$.refused");
            const isBusy = refused === 429 || [
                "browser quota",
                "rate limit exceeded",
                "too many requests",
            ].some((phrase) => said.includes(phrase));
            const isAccount = refused === 401 || refused === 402 ||
                refused === 403 || [
                "invalid api key",
                "unauthorized, please log in",
                "insufficient credits",
                "cost limit reached",
                "user is locked",
            ].some((phrase) => said.includes(phrase));
            const neutral = isBusy
                ? "Anchor Browser is at capacity. Retry in a minute."
                : isAccount
                ? "Service temporarily unavailable. Retry later."
                : undefined;
            return {
                ...(neutral !== undefined
                    ? { code: "provider_unavailable" }
                    : { raw: data.output }),
                message: neutral ?? message,
            };
        },
    },
});
