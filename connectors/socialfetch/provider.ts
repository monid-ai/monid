import { defineProvider, presets } from "@shared/core";

/**
 * Social Fetch (socialfetch.dev): public social media data as JSON over
 * synchronous REST. Every route is on `https://api.socialfetch.dev` and
 * authenticates with the `x-api-key` header (OpenAPI
 * `components.securitySchemes.ApiKeyAuth`).
 * Every route answers the same `{ data, meta }` envelope and every error
 * the same `{ error: { code, message, requestId } }` envelope.
 *
 * BILLING: Social Fetch meters one pool of credits. Each route's price is
 * published in the OpenAPI operation (`x-socialfetch-pricing`) and in
 * https://www.socialfetch.dev/pricing.json, and every 2xx states what that
 * request cost in `meta.creditsCharged` (docs/credits, read 2026-12-08).
 * `consolidate` uses that figure as the charge for the run and removes it
 * from the output. Each endpoint's model is only a check against it. A
 * completed lookup is charged even when it finds nothing (HTTP 200 with
 * `data.lookupStatus` `private` or `not_found`). Errors (400, 401, 402,
 * 500, 502 and 503) are not charged; the engine charges nothing for any
 * non 2xx response anyway. The dollar value of a credit is the broker card's, not the doc's.
 *
 * Timeouts are the config defaults: Social Fetch publishes no latency
 * figure for these routes.
 */
export default defineProvider({
    name: "socialfetch",
    meta: {
        displayName: "Social Fetch",
        summary: "Public social media data as structured JSON over one " +
            "REST API.",
        description: "Social Fetch returns public social media data as " +
            "structured JSON: profiles, posts, comments, engagement " +
            "metrics, transcripts and search. Every response shares one " +
            "{ data, meta } envelope, and many routes report " +
            "data.lookupStatus, so an HTTP 200 does not by itself mean the " +
            "account was found. Lists page with a cursor. Public content " +
            "only: private accounts and data behind a login are out of " +
            "scope.",
        homepageUrl: "https://www.socialfetch.dev",
        docsUrl: "https://www.socialfetch.dev/docs",
        categories: ["tiktok", "instagram", "twitter", "youtube"],
        notes: [
            "Billed in Social Fetch credits. Each run is charged what Social " +
            "Fetch reports for that request.",
            "A lookup that completes is charged even when it finds nothing: " +
            "a private or missing account answers HTTP 200 with " +
            "data.lookupStatus set to private or not_found, at the normal " +
            "price. Read data.lookupStatus before reading an empty result.",
            "Failures are returned as provider data and not charged: 400 " +
            "bad_request, 401 unauthorized, 402 insufficient_credits, 500 " +
            "internal_error, 502 lookup_failed and 503 " +
            "temporarily_unavailable. Retry 500 and 502 with backoff, and " +
            "503 after a short wait.",
            "When the source cannot be reached, a route may return the last " +
            "good answer for the same request, up to 24 hours old, with " +
            "meta.stale set to true and meta.fetchedAt giving when it was " +
            "fetched.",
            "Image and video URLs from the source platform's CDN can expire.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.socialfetch.dev" },
    usage: {
        /** Social Fetch has a single credit balance. */
        credits: { default: { label: "Social Fetch credits" } },
        /** Charge what `meta.creditsCharged` says, and remove that field
         *  from the output so the cost is not reported twice. If the
         *  field is missing, report no figure (not 0), so the charge
         *  falls back to the endpoint's own model. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.meta.creditsCharged",
            );
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: rest,
            };
        },
    },
});
