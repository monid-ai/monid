import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * agentsvc.io — pay-per-call web services for AI agents. One synchronous
 * `POST https://agentsvc.io/api/v1/proxy/<slug>` per service with a JSON
 * body, `Authorization: Bearer <credit token>` auth. This connector covers
 * seven of the catalog's services: web-scrape, web-search, news-search,
 * crypto-news, email-verify, domain-check and sanctions-screen.
 *
 * Auth: a prepaid credit token (`asvc_cr_...`). Without a valid token the
 * vendor answers HTTP 402 with x402 payment requirements; that is a non-2xx
 * response, so it completes as data and settles at zero.
 *
 * Billing: the published prices are US dollars per successful call
 * (https://agentsvc.io/api/v1/services/<slug>, `price_usdc`), so the pool is
 * US dollars (the keenable / exa posture) and each endpoint pins its own
 * flat price. The vendor states that failed calls are never charged, and the
 * engine settles every non-2xx response at zero. The vendor's 2xx body has
 * no usage receipt to read, so there is no `usage.consolidate` and the
 * derived fold is the settled answer.
 *
 * Output: a 2xx body is `{success, data, ...}`; the caller gets the inner
 * `data`. A body without a `data` key passes through unchanged.
 */
export default defineProvider({
    name: "agentsvc",
    meta: {
        displayName: "agentsvc.io",
        summary:
            "Web reading, web and news search, email verification, domain checks and sanctions screening, paid per call.",
        description: "Pay-per-call web services for agents on one prepaid " +
            "token. Read a page as Markdown, search the web or recent " +
            "news, search crypto news, verify whether an email address " +
            "exists, check a domain's registration, DNS and email " +
            "security, and screen a name against the OFAC, EU and UN " +
            "sanctions lists. Each call is a flat price between $0.0015 " +
            "and $0.009 and returns JSON. Failed calls are not charged.",
        homepageUrl: "https://agentsvc.io",
        docsUrl: "https://agentsvc.io/llms.txt",
        categories: [
            "web-scraping",
            "web-search",
            "news-search",
            "email-verification",
            "domain-data",
            "government-data",
        ],
        notes: [
            "Prices are flat per successful call; a failed call draws nothing.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://agentsvc.io" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        /** THE credit system (design D26): the published prices are in
         *  dollars, so the pool is US dollars, same as keenable and exa. */
        credits: { default: { label: "US dollars" } },
        /** Placeholder rate every endpoint overrides with its own
         *  published price. Pinned to the cheapest service in this
         *  connector (web-scrape, $0.0015). */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.0015 },
        },
    },
    output: {
        /** `{success, data, ...}` unwraps to its inner `data`. A body
         *  without a `data` key passes through. Runs after usage settles,
         *  so unwrapping can never change a bill. */
        fromResponse: ({ data, utils }) => {
            const inner = utils.json.optionalGet(data.output, "$.data");
            return inner === undefined ? data.output : inner;
        },
    },
});
