import { defineProvider, presets } from "@shared/core";

/**
 * lobstr.io (lobstr.io): structured data from websites for agents. Every
 * operation runs on ONE wire surface, `POST https://api.lobstr.io/v2/run`
 * with `{source, operation, options}`, Bearer auth, and answers ONE page of
 * records inline (nothing polls). Endpoints are generated from the public
 * catalog (`deno task lobstr:scaffold`): each pins its operation in
 * `toRequest` and its options as static zod.
 *
 * BILLING. lobstr.io meters in CREDITS at a published per-operation price
 * (the catalog's `price.credits_per_call`), and every answer reports what
 * the call consumed in `cost.credits`: that is the vendor's claim (the
 * contextdev posture). An empty page and a failed call cost nothing, so
 * the derived fold counts a PAGE only when the page holds records, and a
 * failed call is a non-2xx error (zero usage). The answer also carries
 * `balance`: OUR account's credits, which never reach a caller. The
 * consolidate plucks `cost` (the claim) and `balance` out of the output in
 * the same motion. The $/credit of the account's plan is the broker card's
 * job, not the doc's.
 *
 * ERRORS are non-2xx `{error: {type, code, message, param, doc_url,
 * request_id, retryable}}` bodies, relayed as data by `output.fromError`.
 * The account-level ones (no credits left, a revoked key, the plan's
 * concurrency) describe OUR account, so their message is replaced.
 */
export default defineProvider({
    name: "lobstr",
    meta: {
        displayName: "lobstr.io",
        summary:
            "Structured data from websites: places, reviews, homes, listings, posts.",
        description: "Structured data from websites for agents: local " +
            "businesses and their reviews (Google Maps, Yelp, Tripadvisor), " +
            "hotels, stays and their reviews (Booking.com, Airbnb, " +
            "Expedia), homes for sale and rent (Zillow, Realtor.com, " +
            "Idealista, SeLoger, Bien'ici), classifieds (Facebook " +
            "Marketplace, leboncoin, La Centrale), products and prices " +
            "(Google Shopping), news (Google News), images (Google Lens, " +
            "Pinterest), YouTube videos, channels, comments and " +
            "transcripts, X profiles and posts, LinkedIn jobs, Stack " +
            "Overflow questions, and the contacts on a company's website. " +
            "One call returns one page of records, as JSON with the same " +
            "fields every time; the site is read live at call time.",
        homepageUrl: "https://www.lobstr.io",
        docsUrl: "https://docs.lobstr.io",
        categories: [
            "maps",
            "hotels",
            "real-estate",
            "classifieds",
            "youtube",
            "twitter",
        ],
        notes: [
            "One call returns one page. When the answer's `next` is not " +
            "null, send `next.options` back as `options` to the same " +
            "endpoint for the following page; stop when you have enough. " +
            "`has_more` true with `next` null comes with `next_error`, " +
            "which says why the rest cannot be read.",
            "Only a page that returns records is billed: an empty page and " +
            "a failed call are free.",
            "`fields` keeps only the record fields you name and shrinks the " +
            "answer; `limit` keeps the first N records of a page at the " +
            "same price.",
            "A record has the same fields on every call: a value the site " +
            "does not show is null, never a missing key.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.lobstr.io/v2" },
    timeouts: { requestMs: 70_000, runMs: 70_000 },
    usage: {
        /** THE credit system: lobstr.io meters ONE pool of credits per
         *  account, at the published per-operation price. */
        credits: {
            default: {
                label: "lobstr.io credits",
                description: "the account's credit balance; each operation " +
                    "states its published price per page",
            },
        },
        /** One page per call, at most: the price is known before the
         *  call. */
        estimate: () => ({ counts: { PAGE: 1 } }),
        /** A page is billed when it holds records (`count`, the records
         *  of this call): an empty page is free on lobstr.io's side. */
        evidence: ({ data, utils }) => {
            const count = utils.json.optionalNum(data.output, "$.count");
            const records = count !== undefined
                ? count
                : utils.json.optionalLen(data.output, "$.results") ?? 0;
            return { counts: { ...(records > 0 ? { PAGE: 1 } : {}) } };
        },
        /** The vendor's OWN claim: every answer reports `cost.credits`.
         *  Pluck `cost` (read + strip) and `balance` (strip: OUR account's
         *  credits) in one motion. Entry OMITTED when the count is absent;
         *  a present 0 (an empty page) prunes to an empty claim and the
         *  derived fold, which counted no page, settles at zero. */
        consolidate: ({ data, utils }) => {
            const cost = utils.json.pluck(data.output, "$.cost");
            const balance = utils.json.pluck(cost.rest, "$.balance");
            const credits = utils.json.optionalGet(
                cost.value ?? null,
                "$.credits",
            );
            return {
                credits: {
                    ...(typeof credits === "number"
                        ? { default: credits }
                        : {}),
                },
                output: balance.rest,
            };
        },
    },
    output: {
        /** THE error digest: lobstr.io errors are non-2xx `{error: {...}}`
         *  bodies. Runs only on provider errors, after zero-usage forcing;
         *  the raw error rides under `raw`. The account-level codes speak
         *  of OUR account (its credits left, its key, its plan), so their
         *  message is replaced and the raw body withheld. */
        fromError: ({ data, utils }) => {
            const error = utils.json.optionalGet(data.output, "$.error");
            const code = utils.json.optionalGet(error ?? null, "$.code");
            const message = utils.json.optionalGet(error ?? null, "$.message");
            const param = utils.json.optionalGet(error ?? null, "$.param");
            const retryable = utils.json.optionalGet(
                error ?? null,
                "$.retryable",
            );
            const account = [
                "insufficient_credits",
                "invalid_api_key",
                "concurrency_limit",
                "balance_unavailable",
            ];
            if (typeof code === "string" && account.includes(code)) {
                return {
                    message: "lobstr.io could not run this call on the " +
                        "platform's account; nothing was charged. Retry " +
                        "later.",
                    code,
                    retryable: code !== "invalid_api_key",
                };
            }
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "lobstr.io API error",
                ...(typeof code === "string" ? { code } : {}),
                ...(typeof param === "string" ? { param } : {}),
                ...(typeof retryable === "boolean" ? { retryable } : {}),
                raw: data.output,
            };
        },
    },
});
