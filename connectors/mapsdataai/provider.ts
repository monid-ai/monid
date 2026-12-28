import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * MapsData (mapsdata.ai) — Google Maps business leads with verified emails.
 * JSON-over-HTTP against `https://mapsdata.ai/api/v1` with
 * `Authorization: Bearer <key>`. The key needs the `scrape:read` and
 * `scrape:write` scopes.
 *
 * One endpoint runs as a durable job (`/jobs`, a scrape that takes minutes
 * to hours) and three answer synchronously (`/categories`,
 * `/categories/validate`, `/regions`): the free lookups an agent needs to
 * build a submission the vendor will accept. `/jobs` authors its own job
 * lifecycle; the `start` here is the lookups' alone, one request and one
 * answer.
 *
 * DELIBERATELY NOT EXPOSED: `GET /jobs`, `GET /jobs/{id}`,
 * `GET /jobs/{id}/download` and `POST /jobs/{id}/cancel`. On the hosted
 * platform every caller shares ONE MapsData workspace, so a by-id reader
 * would let one caller read or cancel another caller's scrape and the list
 * would enumerate all of them. The `/jobs` run returns what a caller paid
 * for: a signed link to the CSV of the billed rows.
 *
 * BILLING — THE POOL IS DOLLARS (the exa / outbound.dev posture): $0.0019 per
 * email delivered, MapsData's published "$1.90 per 1,000 leads with emails"
 * (Starter, billed monthly, https://mapsdata.ai/pricing, read 2026-12-13). One
 * email is one CSV row and one unit of the figure MapsData bills its own
 * subscribers on. The three lookups are FREE.
 */
export default defineProvider({
    name: "mapsdataai",
    meta: {
        displayName: "MapsData",
        summary: "Google Maps business leads with verified emails, by " +
            "category and location.",
        description: "MapsData scrapes Google Maps for every business in a " +
            "category across whole regions or named cities in the US, " +
            "Canada, the UK, Australia and the EU, then visits each business's " +
            "website to find contact emails and verifies them. The leads " +
            "come as a CSV link, each with the business name, phone, " +
            "address, website, domain, rating, review count, categories, " +
            "opening hours, Google Maps URL and a verified email. Built for " +
            "outbound lead lists: a single job can cover a whole state, " +
            "deduplicated by business. Categories must be canonical Google " +
            "Maps categories, so resolve free-text terms with " +
            "mapsdataai#categories/validate first.",
        homepageUrl: "https://mapsdata.ai",
        docsUrl: "https://mapsdata.ai/api-scrapes",
        categories: ["maps"],
        notes: [
            "Every error answers `{message, code, field, raw}`; `code` is a " +
            "stable machine string (for example `unsupported_query` or " +
            "`unknown_regions`) and `raw.error.details` carries suggestions " +
            "where the vendor has them.",
            "`billing_required` is not about the caller's balance: the " +
            "provider is temporarily unavailable, so try again later.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://mapsdata.ai/api/v1" },
    timeouts: { requestMs: 15_000, runMs: 30_000 },
    lifecycle: {
        /** The lookups' one request (`/jobs` states its own start), a plain
         *  relay but for the status of a refusal about the platform's account
         *  (change design D7): MapsData's 403 answers as the 402 that
         *  `output.fromError`'s `billing_required` goes with. */
        start: async ({ utils }) => {
            const res = await utils.request();
            const code = utils.json.optionalGet(res.body, "$.error.code");
            return {
                kind: "COMPLETED",
                ...(res.status === 403 &&
                        (code === "org_cancelled" || code === "org_blocked")
                    ? { httpStatus: 402, providerHttpStatus: 403 }
                    : { httpStatus: res.status }),
                output: res.body,
            };
        },
    },
    usage: {
        /** THE credit system (design D26): dollars. One pool, `default`. */
        credits: { default: { label: "US dollars" } },
        /** The lookups are free; `/jobs` overrides with its per-email model. */
        model: { kind: UsageModelKind.FREE },
    },
    output: {
        /** MapsData's error envelope is `{error: {code, message, field?,
         *  details, request_id?}}` on every 4xx and 5xx. The `/jobs`
         *  lifecycle shapes its synthesized failures the same way, so this
         *  one mapper serves both. Vendor non-2xx is DATA — zero usage.
         *
         *  Four codes are about the platform's own MapsData account (402:
         *  credits spent, payment failed; 403: subscription cancelled,
         *  organization suspended). The caller cannot fix those and must not
         *  read them as its own billing: they answer as the provider being
         *  unavailable, without the vendor body, and are logged for the
         *  operator (change design D7). `queue_depth_exceeded` is not one:
         *  the caller can retry it. */
        fromError: ({ data, utils, logger }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            if (
                code === "lead_limit_reached" || code === "org_past_due" ||
                code === "org_cancelled" || code === "org_blocked"
            ) {
                logger.error("MapsData refused the platform's account", {
                    code,
                });
                return {
                    message: "The provider is temporarily unavailable. " +
                        "Please try again later.",
                    code: "billing_required",
                };
            }
            const field = utils.json.optionalGet(data.output, "$.error.field");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "MapsData API error",
                ...(typeof code === "string" ? { code } : {}),
                ...(typeof field === "string" ? { field } : {}),
                raw: data.output,
            };
        },
    },
});
