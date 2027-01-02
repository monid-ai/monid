import { defineProvider } from "@shared/core";

/**
 * Scrappey (scrappey.com) — a pay-per-success web data API: any URL fetched
 * through a real browser (JavaScript rendering, residential proxies with
 * country selection, cookies, browser actions, challenge handling) or as a fast
 * direct HTTP request with a browser TLS fingerprint. ONE host, ONE route:
 * every command is `POST https://publisher.scrappey.com/api/v1?key=<key>`
 * with the verb in the body's `cmd`, so every endpoint here pins the same
 * `request.path` and declares its public `endpoint` (design D22, the
 * contactout posture for a shared native path).
 *
 * AUTH: the key rides the `key` QUERY parameter — the vendor reads no header
 * (docs.scrappey.com "Getting started" and llms.txt). `presets.auth.query`
 * was removed for lack of a user (see shared/core/presets/auth.ts), so the
 * inject is spelled inline (the opoint posture for a non-preset shape).
 *
 * WIRE (lifecycle, the opoint / dataforseo posture): Scrappey answers a
 * failed SCRAPE — a blocked page, an unfinished challenge, a proxy fault —
 * with HTTP 200 and `{data: "error", error: "<message>: CODE-XXXX",
 * billed: false}`. The declarative path judges by transport status alone and
 * would bill those, so the provider-level `lifecycle.start` takes the one
 * exchange and SYNTHESIZES a status for an in-band failure
 * (`providerHttpStatus` keeps their 200); the engine then zero-bills it.
 * Gateway refusals are real non-2xx (503 CODE-0001 overloaded, 504
 * CODE-0064 timeout, 500 CODE-0021) and are relayed as data; pre-flight
 * refusals (bad key 400, no balance 400, banned target 403) are PLAIN TEXT,
 * which the engine's sniffing decode keeps as a string.
 *
 * BILLING: Scrappey meters one prepaid balance in its own credits (list
 * price 1 credit = EUR 0.001, larger top-ups add a bonus — the euro
 * conversion is the broker card's job, so the pool is credits). A request
 * is charged ONLY when it succeeded — `data: "success"` with
 * `solution.verified: true` — which is exactly the gate `start` enforces:
 *   - browser request (`requestType` "browser", the default): 1 credit
 *   - direct HTTP request (`requestType` "request"):          0.1 credit
 *   - plus `solution.additionalCost` when the run incurred a surcharge
 *     (AI `autoparse` +5, DeepSeek autoparse +1, an automatically solved
 *     captcha +0.6 to +2). Proxies (premium / mobile / datacenter),
 *     screenshots, video and PDF carry no surcharge.
 * No response carries the total, so there is no `consolidate`; each endpoint
 * counts its base line from `solution.type` and the surcharge from
 * `solution.additionalCost`, in TENTHS of a credit (a 0.6 captcha is 6 ×
 * 0.1) so the fold stays exact under whole-unit rounding.
 *
 * NOT EXPOSED: `session` (and the `sessions.*` commands). Sessions are
 * scoped to the API key, and on a hosted gateway every caller shares one
 * key — a caller-chosen session id could reach another caller's browser
 * state. Each request therefore runs in its own fresh session.
 *
 * Timeouts: the publisher answers a coded 504 after 240 s and its socket
 * backstop fires at 300 s, so 300 s request / 310 s run.
 */
export default defineProvider({
    name: "scrappey",
    meta: {
        displayName: "Scrappey",
        summary: "Fetch any web page through a real browser or a fast " +
            "HTTP client, with residential proxies included.",
        description: "Pay-per-success web data API for agents. Fetch any " +
            "URL through a real browser — JavaScript rendering, " +
            "residential proxies with country selection, cookies, local " +
            "storage, custom headers, and scripted browser actions " +
            "(click, type, scroll, wait, run JavaScript) — or as a direct " +
            "HTTP request with a browser fingerprint at a tenth of the " +
            "price. Get the page back as HTML, plain text, clean " +
            "Markdown, a full-page screenshot, a PDF, or AI-extracted " +
            "JSON in your own structure. Bot-verification challenges are " +
            "handled automatically. Failed requests are never charged.",
        homepageUrl: "https://scrappey.com",
        docsUrl: "https://docs.scrappey.com",
        categories: ["web-scraping"],
        notes: [
            "Only successful requests are charged. A request that comes " +
            "back blocked, unverified, or with an error code settles as a " +
            "provider error with zero usage; the error message carries " +
            "Scrappey's code (CODE-0002 blocked, CODE-0004 challenge not " +
            "completed, CODE-0024 proxy timeout, CODE-0064 took too long, " +
            "CODE-0067 invalid parameters) and, when available, an `info` " +
            "link explaining it.",

            "A browser request typically takes 10-30 seconds and can take " +
            "up to 4 minutes on heavily protected pages; a direct HTTP " +
            'request (`requestType: "request"`) about 5 seconds.',

            "Every request runs in a fresh browser session: `session` and " +
            "the session commands are not available through this " +
            "connector, so state does not carry between calls. Use " +
            "`browserActions` (including `goto`) or `pageUrl` to do " +
            "multi-step work inside one request.",
        ],
    },
    auth: {
        /** Scrappey reads the key from `?key=` only. */
        inject: ({ data }) => ({
            ...data.request,
            query: { ...data.request.query, key: [data.params.apiKey] },
        }),
    },
    // The engine sends JSON bodies as `application/json`, which the
    // publisher requires (any other content type answers 400).
    request: { baseUrl: "https://publisher.scrappey.com/api" },
    timeouts: { requestMs: 300_000, runMs: 310_000 },
    usage: {
        /** THE credit system: one prepaid balance of Scrappey credits. */
        credits: { default: { label: "Scrappey credits" } },
    },
    lifecycle: {
        /**
         * The relay: send the request as built, then read the verdict.
         *   - vendor non-2xx                 → relayed as data (zero usage)
         *   - 200 + data "success" + verified → relayed verbatim (billed)
         *   - 200 + anything else             → SYNTHESIZED status by code:
         *       CODE-0001 → 503, CODE-0064 → 504, CODE-0029 → 429,
         *       CODE-0058 / CODE-0067 → 400, CODE-0027 → 422, else 502.
         * A 200 without a verdict (an account with a webhook configured
         * answers `{status: "OK", webhook_id}`) is a failure too: the
         * result went elsewhere and must not reach the billing gate.
         */
        start: async ({ utils, logger }) => {
            const res = await utils.request();
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const isObject = typeof res.body === "object" &&
                res.body !== null && !Array.isArray(res.body);
            const verdict = isObject
                ? utils.json.optionalGet(res.body, "$.data")
                : undefined;
            const verified = isObject
                ? utils.json.optionalGet(res.body, "$.solution.verified")
                : undefined;
            if (verdict === "success" && verified === true) {
                return { kind: "COMPLETED", httpStatus: 200, output: res.body };
            }
            const error = isObject
                ? utils.json.optionalGet(res.body, "$.error")
                : undefined;
            const found = typeof error === "string"
                ? error.match(/CODE-(\d{4,5})/)
                : null;
            const code = found ? found[1] : "";
            let httpStatus = 502;
            if (code === "0001") httpStatus = 503;
            if (code === "0064") httpStatus = 504;
            if (code === "0029") httpStatus = 429;
            if (code === "0058" || code === "0067") httpStatus = 400;
            if (code === "0027") httpStatus = 422;
            logger.warn("scrappey in-band failure — synthesizing a status", {
                code: code === "" ? null : code,
                httpStatus,
            });
            return {
                kind: "COMPLETED",
                httpStatus,
                providerHttpStatus: res.status,
                output: res.body,
            };
        },
    },
    output: {
        /**
         * One error shape for every failure: `{message, code?, info?, raw}`.
         * JSON failures carry `error` ("<message>: CODE-XXXX") and maybe an
         * `info` link; pre-flight refusals are plain text (kept as the
         * message); a malformed JSON body answers `{message}`.
         */
        fromError: ({ data, utils }) => {
            const body = data.output;
            if (typeof body === "string") {
                return {
                    message: body !== "" ? body : "Scrappey API error",
                    raw: body,
                };
            }
            const isObject = typeof body === "object" && body !== null &&
                !Array.isArray(body);
            const error = isObject
                ? utils.json.optionalGet(body, "$.error")
                : undefined;
            const plain = isObject
                ? utils.json.optionalGet(body, "$.message")
                : undefined;
            const info = isObject
                ? utils.json.optionalGet(body, "$.info")
                : undefined;
            const message = typeof error === "string" && error !== ""
                ? error
                : typeof plain === "string" && plain !== ""
                ? plain
                : "Scrappey API error";
            const found = message.match(/CODE-\d{4,5}/);
            return {
                message,
                ...(found ? { code: found[0] } : {}),
                ...(typeof info === "string" ? { info } : {}),
                raw: body,
            };
        },
    },
});
