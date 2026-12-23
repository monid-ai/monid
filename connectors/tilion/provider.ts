import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Tilion (https://tilion.dev) - the stealth cloud browser for agents. One
 * REST surface at https://back.tilion.dev/v1, Bearer API key.
 *
 * PHASE 1 of the connector (owner go-ahead 2026-12-07): the browser session
 * as an OWNED RESOURCE (`tilion/browser-session`), the 23 session, drive
 * and file endpoints and the 3 challenge endpoints. Page reads, crawl, scrape,
 * fetch, search and agent tasks are later phases and are NOT here.
 * Profiles, saved logins and the recordings list were REMOVED from phase 1
 * (2026-12-08): see TENANCY.
 *
 * BILLING MODEL (Tilion's standard public pricing, tilion.com/pricing,
 * owner decision 2026-12-07). Two things bill, both per session through
 * the resource rate card (resources/browser-session), both read from
 * Tilion's own session record: browser time at $0.03 per hour, metered per
 * second, and egress per GB (premium, residential, ISP or mobile, $5.00;
 * datacenter $0.10). Bring-your-own proxy ($0.20) is not
 * offered here. Actions, screenshots, page reads and CAPTCHA solves are
 * unlimited, so EVERY endpoint here is FREE. A flat $0 PER_CALL is
 * unrepresentable (zConsumes.amount must be positive), so FREE is the
 * lawful spelling of "$0 per call".
 *
 * TENANCY. Monid holds ONE Tilion key for every workspace, so anything
 * Tilion scopes to the account is shared by every workspace. Sessions are
 * gated through the resource ownership window (list-browsers is served
 * from it, never from the pooled list; every session route `uses` the
 * resource, keyed on the same session_id that goes on the wire). Profiles
 * and saved logins are account-wide upstream, and Tilion loads every
 * saved login into every later session of the key, so one workspace's
 * imported login would sign another workspace's browser in. They are out
 * of phase 1 until Tilion scopes them per end user; the recordings list
 * (account-wide) is out with them.
 *
 * ERRORS. Tilion answers non-2xx with `{detail}` in three shapes (a
 * string, an `{error, message, ...}` object, or a 422 validation list) and
 * a few top-level `{error, message}` bodies (504 deadlines). The engine
 * zero-bills every non-2xx; `output.fromError` below digests the three
 * shapes into ONE `{error, message, retryable?, raw}` so callers branch on
 * a stable slug. An ended session answers 410 with its terminal record:
 * digested as `session_ended`.
 *
 * MONID'S ACCOUNT STAYS PRIVATE. Every call runs on Monid's key, so a
 * wallet, plan, quota or key fact in a Tilion body is about Monid, not the
 * buyer. `fromError` drops those fields and answers the account refusals
 * with a neutral `provider_unavailable` (an agent would otherwise tell its
 * user to top up the wrong wallet or fix the wrong key): the slugs
 * insufficient_credits, quota_exceeded, premium_egress_exhausted and
 * account_suspended, and the plain-string refusals of Monid's key (401,
 * missing scope, spend limit). The two 429s on Monid's shared key,
 * `concurrency_limit` and `rate_limited`, read as busy capacity.
 * `fromResponse` drops `owner` from
 * success bodies and rewrites Read Page's `premium_required`, which
 * describes Monid's plan. Same rules as the V1 Tilion adaptor.
 */
export default defineProvider({
    name: "tilion",
    meta: {
        displayName: "Tilion",
        summary:
            "Superfast stealth browsing: open protected websites, fill forms, extract page content, and download files",
        description: "Complete tasks on protected websites with a " +
            "superfast stealth browser built to get past Cloudflare, " +
            "Akamai, Kasada, and DataDome. Sign in, submit forms, extract " +
            "clean Markdown, and download files in one persistent Chrome " +
            "session. Control every step through our HTTP API, CDP, or " +
            "Playwright, with residential proxies and built-in CAPTCHA " +
            "solving.",
        homepageUrl: "https://tilion.com",
        docsUrl: "https://docs.tilion.dev",
        categories: ["browser-automation"],
        notes: [
            "Use a browser session opened by this workspace. Defaults: " +
            "5-minute idle timeout and 1-hour lifetime.",
            "Browser time costs $0.03/hour, billed per second; close " +
            "sessions when finished. Calls have no per-action charge; " +
            "traffic bills $5/GB, downloads $0.10/GB.",
            "Run one drive operation at a time. An attached CDP/Playwright " +
            "client blocks HTTP drives with 409; status reads still work.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://back.tilion.dev/v1" },
    // The spec's sync budget: 30 s per request. Endpoints with a longer
    // vendor budget (navigate recovery, act's first observation, read-page,
    // solve, the agent task) override.
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        /** Every endpoint is FREE, so NO provider-level `credits` pool is
         *  declared here: the compiler (D6b) requires a provider pool to
         *  be drained by at least one endpoint, and nothing per call
         *  bills. The billable lines live on the browser-session resource
         *  (browser-time, egress-premium, egress-datacenter), whose rate
         *  card and readings name the `default` pool in TILION CREDITS
         *  (1 credit = $0.002, Tilion's own wallet unit; the broker card
         *  converts to dollars). */
        model: { kind: UsageModelKind.FREE },
    },
    output: {
        /**
         * Success bodies: `owner` (Monid's Tilion account) is dropped, and
         * Read Page's `premium_required` (set when a page needs a paid
         * exit Monid's plan cannot use) becomes a plain notice. Top level
         * only: nested objects can be page or site data.
         */
        fromResponse: ({ data }) => {
            const out = data.output;
            if (out === null || typeof out !== "object" || Array.isArray(out)) {
                return out;
            }
            const kept: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(out)) {
                if (key === "owner") continue;
                kept[key] = key === "premium_required" &&
                        value !== null && value !== false
                    ? "residential unlock unavailable"
                    : value;
            }
            return kept as typeof out;
        },
        /**
         * THE error digest: Tilion's three `detail` shapes and the
         * top-level `{error}` bodies become one `{error, message,
         * retryable?, raw}`. Runs only on provider errors, after zero-usage
         * forcing; the raw body rides under `raw` (digest, never hide),
         * except for the account refusals and the two shared-key 429s,
         * whose bodies hold only Monid's account facts.
         */
        fromError: ({ data, utils }) => {
            const $ = utils.json;
            // Monid's own Tilion account (plan, wallet, upgrade link) is
            // not the buyer's business: drop those fields from every body
            // before it is digested or passed on under `raw`.
            const scrub = (value: unknown): unknown => {
                if (
                    value === null || typeof value !== "object" ||
                    Array.isArray(value)
                ) {
                    return value;
                }
                const kept: Record<string, unknown> = {};
                for (const [key, inner] of Object.entries(value)) {
                    if (
                        key === "upgrade" || key === "upgrade_url" ||
                        key === "owner" || key === "plan" || key === "tier" ||
                        key === "wallet" || key === "balance" ||
                        key === "credits" || key === "redeem_url" ||
                        key === "checkout" || key === "required"
                    ) {
                        continue;
                    }
                    kept[key] = scrub(inner);
                }
                return kept;
            };
            const named = $.optionalGet(data.output, "$.detail.error") ??
                $.optionalGet(data.output, "$.error");
            const slug = typeof named === "string" ? named : undefined;
            // Refusals of Monid's key come as a plain string with no slug,
            // and this hook does not see the status: "Invalid API key",
            // "this API key lacks the '...' scope", and the key's spend
            // limit, whose wording Tilion does not document. Phrases with a
            // space never match a URL quoted in a 400.
            const text = $.optionalGet(data.output, "$.detail");
            const lower = typeof text === "string" ? text.toLowerCase() : "";
            const refusesOurKey = [
                "api key",
                "spend limit",
                "spending limit",
                "credit limit",
            ].some((phrase) => lower.includes(phrase));
            if (
                slug === "insufficient_credits" || slug === "quota_exceeded" ||
                slug === "premium_egress_exhausted" ||
                slug === "account_suspended" || refusesOurKey
            ) {
                return {
                    error: "provider_unavailable",
                    message: "The browser provider is temporarily " +
                        "unavailable. Try again later.",
                    retryable: true,
                };
            }
            if (slug === "concurrency_limit") {
                // the cap is Monid's whole account, shared by every
                // workspace: `limit` is a plan fact, and the session to
                // close is usually not the caller's
                return {
                    error: "concurrency_limit",
                    message: "Browser capacity is busy right now. Wait a " +
                        "minute and retry, and close sessions you no " +
                        "longer need.",
                    retryable: true,
                };
            }
            if (slug === "rate_limited") {
                // the throttle is per key, and every workspace shares ours
                const wait = $.optionalGet(
                    data.output,
                    "$.detail.retry_after_seconds",
                );
                return {
                    error: "rate_limited",
                    message: "Too many browser requests right now. Wait " +
                        "and retry.",
                    retryable: true,
                    ...(typeof wait === "number"
                        ? { retry_after_seconds: wait }
                        : {}),
                };
            }
            const out = scrub(data.output) as typeof data.output;
            const isObject = out !== null && typeof out === "object" &&
                !Array.isArray(out);
            const str = (value: unknown): string | undefined =>
                typeof value === "string" && value !== "" ? value : undefined;
            const detail = isObject
                ? $.optionalGet(out, "$.detail")
                : undefined;
            if (typeof detail === "string") {
                return { error: "request_refused", message: detail, raw: out };
            }
            if (Array.isArray(detail)) {
                const problems = detail.map((item) => {
                    const loc = $.optionalGet(item, "$.loc");
                    const where = Array.isArray(loc)
                        ? loc.map((part) => String(part)).join(".") + ": "
                        : "";
                    return where +
                        (str($.optionalGet(item, "$.msg")) ?? "invalid");
                });
                return {
                    error: "validation_error",
                    message: problems.join("; "),
                    raw: out,
                };
            }
            if (
                detail !== undefined && detail !== null &&
                typeof detail === "object"
            ) {
                const slug = str($.optionalGet(detail, "$.error"));
                const state = str($.optionalGet(detail, "$.state"));
                const reason = str($.optionalGet(detail, "$.reason"));
                const retryable = $.optionalGet(detail, "$.retryable");
                const ended = slug === undefined && state !== undefined;
                return {
                    error: slug ??
                        (ended ? "session_ended" : "request_refused"),
                    message: str($.optionalGet(detail, "$.message")) ??
                        (ended
                            ? "the session has ended (" + (reason ?? state) +
                                "); open a new one"
                            : slug ?? "Tilion refused the request"),
                    ...(typeof retryable === "boolean" ? { retryable } : {}),
                    raw: out,
                };
            }
            const top = isObject
                ? str($.optionalGet(out, "$.error"))
                : undefined;
            if (top !== undefined) {
                const retryable = $.optionalGet(out, "$.retryable");
                return {
                    error: top,
                    message: str($.optionalGet(out, "$.message")) ?? top,
                    ...(typeof retryable === "boolean" ? { retryable } : {}),
                    raw: out,
                };
            }
            return {
                error: "provider_error",
                message: str(out) ?? "Tilion API error",
                raw: out,
            };
        },
    },
});
