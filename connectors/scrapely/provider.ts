import { defineProvider, presets } from "@shared/core";

/**
 * Scrapely — the X (Twitter) data API behind scrapely.co. JSON over HTTP
 * against `https://app.scrapely.co/api/v1`, auth `X-API-Key` (the vendor
 * also accepts `Authorization: Bearer`; one spelling is enough).
 *
 * Seven endpoints, one credit pool (published prices, scrapely.co/pricing
 * and the OpenAPI at scrapely.co/openapi.yaml, captured 2026-12-14; email
 * repriced 2026-12-15): `default`, the prepaid DATA BALANCE in US dollars.
 * Post search ($0.00015/post), people search ($0.001/person), website
 * finder ($0.01/domain found), email finder ($0.05/verified email) and
 * follower lists ($0.00001/user) all draw it. (Legacy workspaces that still
 * hold Scrapely enrichment credits spend a credit on an email first; an
 * operator workspace holds none, so that path is not modeled.)
 *
 * The data-balance endpoints report their own draw as a top-level
 * `charged_usd` (people search, post search, website batch, email) — the
 * vendor's claim (D27), plucked out here. `balance_usd` rides beside it
 * and is OUR account's balance, so it is stripped from both success and
 * error payloads (the contextdev posture). Follower lists carry their meter
 * nested on the job (`list.charged_usd`) and settle it on the endpoint.
 *
 * Endpoints deliberately NOT ported: profile lookup (`/enrich/profile`,
 * `/enrich/twitter`), listeners, wallet, and every DM / campaign / account
 * route — the latter are seat-based outreach tooling, not data.
 */
export default defineProvider({
    name: "scrapely",
    meta: {
        displayName: "Scrapely",
        summary: "X (Twitter) data: post search, a 60M-profile people " +
            "database, follower lists, and handle-to-website/email lookups.",
        description: "Scrapely's X (Twitter) data API, pay as you go. " +
            "Search X posts by keyword with X's own search syntax (Top or " +
            "Latest); search a database of 60M+ X profiles by bio, name, " +
            "location and follower counts, with free match counts before " +
            "you pay for rows; scrape the followers, the following, or only " +
            "the blue-check VERIFIED followers of any public handle; turn an " +
            "X handle into the company website behind it; and turn an X " +
            "handle into a verified work email. Handles go in with or " +
            "without '@', or as an x.com profile URL.",
        homepageUrl: "https://scrapely.co",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter"],
        notes: [
            "Scrapely answers errors as `{error, message?}`; a 402 " +
            "`insufficient_balance` means the operator's data balance " +
            "cannot cover the call and nothing was charged.",
            "Rate limit: 120 requests per minute per API key (429 with " +
            "`retry_after` seconds beyond it).",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://app.scrapely.co/api/v1" },
    /** Above the vendor's own route ceilings: post search answers within
     *  its ~45 s upstream timeout on a 60 s route. Website and email
     *  lookups override upward; the list job and its readers set their
     *  own. */
    timeouts: { requestMs: 65_000, runMs: 70_000 },
    usage: {
        credits: {
            /** The data balance is prepaid US dollars and every price on
             *  it is published in dollars, so the pool IS dollars. */
            default: {
                label: "US dollars",
                description: "Scrapely's prepaid data balance",
            },
        },
        /** The vendor's OWN claim (D27): `charged_usd` at the top level of
         *  every billed data-balance response. Plucked (read + strip) —
         *  NOT omitted, since `omit` is deep and would also strip the
         *  per-handle `charged_usd` inside website results, which stays as
         *  provenance. Entry OMITTED when absent (a free `count_only`
         *  search, the email finder, the list readers); a present 0 prunes
         *  and the derived fold settles. `balance_usd` is our account's
         *  balance and leaves the payload in the same pass. */
        consolidate: ({ data, utils }) => {
            const charged = utils.json.pluck(data.output, "$.charged_usd");
            const { rest } = utils.json.pluck(charged.rest, "$.balance_usd");
            return {
                credits: {
                    ...(typeof charged.value === "number"
                        ? { default: charged.value }
                        : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** `{error, message?}` → `{message, error?, raw}`. `error` is a
         *  machine code when `message` is present (`insufficient_balance`)
         *  and the only human text when it is not ("type must be top or
         *  latest"). Vendor non-2xx is DATA, zero-billed by the engine.
         *  Our balance leaves the payload twice over: `balance_usd` (on
         *  402s) is dropped from `raw`, and the email finder's 402 text
         *  "Your data balance ($0.01) can't cover..." loses the amount in
         *  both message copies. The public `price_usd` stays. */
        fromError: ({ data, utils }) => {
            const scrub = (text: string) =>
                text.replace(/(data balance) \(\$[^)]*\)/gi, "$1");
            const rawMessage = utils.json.optionalGet(
                data.output,
                "$.message",
            );
            const message = typeof rawMessage === "string"
                ? scrub(rawMessage)
                : rawMessage;
            const error = utils.json.optionalGet(data.output, "$.error");
            const raw = utils.json.omit(data.output, ["balance_usd"]);
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : typeof error === "string" && error !== ""
                    ? error
                    : "Scrapely API error",
                ...(typeof error === "string" ? { error } : {}),
                raw: typeof message === "string" &&
                        raw !== null && typeof raw === "object" &&
                        !Array.isArray(raw)
                    ? { ...raw, message }
                    : raw,
            };
        },
    },
});
