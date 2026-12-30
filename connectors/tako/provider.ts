import { defineProvider, presets } from "@shared/core";

/**
 * Tako: one search over licensed, structured data and the live web, and the
 * export of what it found.
 *
 * BILLING. Every call pays Tako's own receipt, `usage.total_cost_usd`:
 * `consolidate` claims it and plucks `usage` out of the output. A $0 receipt
 * (`quote_only`, an `offset` past the last row) prunes to an empty claim and
 * falls back to each endpoint's evidence, which counts nothing for it, so the
 * call is free. That is why the base price is a counted line (`call`, 1 or 0)
 * and not a flat `PER_CALL`, which would bill it anyway (vaquill
 * cross-state). Without a receipt the evidence bills the base price plus what
 * Tako delivered: each endpoint's `usage.evidence` says what counts.
 *
 * RATES, pinned in each endpoint's model: Tako's list rates
 * (https://tako.com/pricing and
 * https://docs.tako.com/documentation/integrating-tako/contents/pricing,
 * read 2026-12-14), each one seen in a recorded receipt: $0.007 a search
 * (`fixtures/recorded-search-fast.json`), $0.012 at effort deep, so deep
 * adds $0.005 (`recorded-search-deep.json`), $0.001 an export
 * (`recorded-contents-web-page.json`), and $0.00001, the smallest unit
 * every recorded receipt is a whole multiple of. Markup 0: the caller pays
 * what Tako charges.
 *
 * ONE REQUEST, through a single-shot `lifecycle.start` (mapsdataai,
 * dataforseo), because only a lifecycle fn sees the status and the headers:
 *   - 401 (the key is missing or invalid), 402 (Tako balance empty) and 429
 *     `BUDGET_EXCEEDED` (a spend budget on the key) refuse Monid's account,
 *     not the caller: Monid sends the key, so the caller can do nothing
 *     about them, and Tako's text would read as the caller's own key, tell
 *     them to top up or name the budget. They answer 503 with a neutral
 *     body and an ERROR log, the real status kept as `providerHttpStatus`
 *     (mapsdataai rewrites its account refusal's status the same way).
 *   - 429 `RATE_LIMIT_EXCEEDED` and 503 gain the wait of their `Retry-After`
 *     header as `retryAfterSeconds`: Tako's OpenAPI tells a caller to wait
 *     it out on both, and no response header reaches the caller. A 529
 *     stays as sent, since Tako asks not to retry it automatically. Seconds
 *     only: a closed-term fn has no `Date` to read the HTTP-date form with.
 *   - A 2xx without a receipt is logged as a WARN.
 * Every other answer is relayed as Tako sent it; non-2xx bills nothing.
 */
export default defineProvider({
    name: "tako",
    meta: {
        displayName: "Tako",
        summary: "Search structured data and the web in one call, with " +
            "cited charts and the data behind them.",
        description: "Search a knowledge graph of licensed, structured data " +
            "and the live web in one call. Data results are cards: a chart " +
            "or table with its sources, a description of what it shows, and " +
            "rows you can export. Coverage includes markets and company " +
            "fundamentals, economic indicators, people and companies, " +
            "website traffic and SEO, sports, weather, prediction markets " +
            "and demographics. Search with tako#v3/search, then fetch a " +
            "card's rows or a web page's text with tako#v1/contents.",
        homepageUrl: "https://tako.com",
        docsUrl: "https://docs.tako.com",
        categories: ["web-search", "macro", "equities", "web-extraction"],
        notes: [
            "Each call bills what Tako reports in the response's " +
            "usage.total_cost_usd, also above the hold. The output carries " +
            "no usage.",
            "A call Tako reports at $0 is free.",
            "Without usage.total_cost_usd, a search bills its base price " +
            "plus the cost of each card Tako delivered inline or as a link, " +
            "and an export bills the cost of each item it delivered. Quoted " +
            "items and web results never count.",
            "Errors are free.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://tako.com/api" },
    /** Above the 60 s at which Tako stops a request, so a call Tako still
     *  bills is not cut off. The 60 s is Tako's own server limit as its
     *  engineer gave it in this connector's first version; Tako's docs give
     *  no number. Drilled latency 2026-12-14: at most 4.1 s (deep search)
     *  and 9.0 s (an unreadable page's 404). */
    timeouts: { requestMs: 75_000, runMs: 75_000 },
    lifecycle: {
        start: async ({ utils, logger }) => {
            const res = await utils.request();
            const body = res.body;
            if (
                res.status === 401 || res.status === 402 ||
                (res.status === 429 &&
                    utils.json.optionalGet(body, "$.error_type") ===
                        "BUDGET_EXCEEDED")
            ) {
                logger.error(
                    "Tako refused Monid's account: check the key, top up " +
                        "the Tako balance or raise the key's budget",
                    { status: res.status, error: body },
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 503,
                    providerHttpStatus: res.status,
                    output: {
                        error_type: "SERVICE_UNAVAILABLE",
                        error_message: "The provider is temporarily " +
                            "unavailable. Please try again later.",
                    },
                };
            }
            const wait = res.headers["retry-after"];
            if (
                (res.status === 429 || res.status === 503) && body !== null &&
                typeof body === "object" && !Array.isArray(body) &&
                wait !== undefined && /^\d+(\.\d+)?$/.test(wait.trim())
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: {
                        ...body,
                        retryAfterSeconds: Math.ceil(Number(wait)),
                    } as typeof body,
                };
            }
            const total = utils.json.optionalGet(
                body,
                "$.usage.total_cost_usd",
            );
            if (
                res.status >= 200 && res.status < 300 &&
                !(typeof total === "number" && total >= 0)
            ) {
                logger.warn(
                    "Tako answered without usage.total_cost_usd: the call " +
                        "bills the delivered items instead",
                    { status: res.status },
                );
            }
            return { kind: "COMPLETED", httpStatus: res.status, output: body };
        },
    },
    usage: {
        credits: { default: { label: "US dollars" } },
        /** Tako's receipt, claimed whole. Only a number at least 0 is a
         *  receipt; anything else is no receipt and the evidence settles.
         *  `optionalGet`, not `optionalNum`: a present non-number would
         *  throw there, failing a call Tako has already billed. */
        consolidate: ({ data, utils }) => {
            const total = utils.json.optionalGet(
                data.output,
                "$.usage.total_cost_usd",
            );
            const { rest } = utils.json.pluck(data.output, "$.usage");
            return {
                credits: {
                    ...(typeof total === "number" && total >= 0
                        ? { default: total }
                        : {}),
                },
                output: rest,
            };
        },
    },
});
