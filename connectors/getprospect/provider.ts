import { defineProvider, presets } from "@shared/core";

/**
 * GetProspect (getprospect.com): B2B contact data. Nine synchronous JSON
 * POSTs on `https://api.getprospect.com/v2`, authenticated by `x-api-key`:
 * email finder, email verifier, person / company enrichment, mobile phone
 * finder, people and company search, a free people count and free filter
 * suggestions.
 *
 * BILLING. A lookup is charged only when it is answered, so every paid
 * endpoint COUNTS from the response (`usage.evidence`): an address found, a
 * definitive verdict, a person or company matched, a number found, a search
 * row returned. GetProspect prices each of those apart, so each is its own
 * credit pool, one credit per unit; the money rate of a pool is the
 * contract's, not the doc's (the contactout posture). Responses carry no
 * per-call meter, so there is no `usage.consolidate`: the fold is the bill.
 *
 * A MISS IS FREE, and arrives in one of two shapes depending on how the
 * GetProspect workspace is set up: a 404, or a 200 with `success: false` and
 * `NOT_FOUND` in `errors`. The first is zero-billed by the engine, the second
 * counts 0 in each endpoint's `evidence`.
 */
export default defineProvider({
    name: "getprospect",
    meta: {
        displayName: "GetProspect",
        summary: "B2B contact data: find and verify work emails, find " +
            "mobile numbers, enrich and search people and companies.",
        description: "GetProspect: B2B contact data for agents. Find a " +
            "person's verified work email from a name and company, verify " +
            "an address you already have, find a mobile number, enrich a " +
            "person or a company from a LinkedIn URL, email, domain or " +
            "name, and search people and companies by job title, " +
            "seniority, location, industry, headcount and technologies. " +
            "Only addresses confirmed as deliverable are returned, never " +
            "guesses, and a lookup that finds nothing is free.",
        homepageUrl: "https://getprospect.com",
        docsUrl: "https://getprospect.com/api-docs",
        categories: ["people-enrichment", "company-enrichment"],
        notes: [
            "A lookup that finds nothing is free. It answers 404, or 200 " +
            "with `success: false` and `NOT_FOUND` in `errors`.",
            "A repeated lookup is charged again.",
            "A 408 means a live search is still running: nothing was " +
            "charged, ask again after about two minutes.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.getprospect.com/v2" },
    // GetProspect answers a live email or phone search within 95 s, with a
    // 408 when it is still running by then.
    timeouts: { requestMs: 100_000, runMs: 105_000 },
    lifecycle: {
        /**
         * The default relay, with what GetProspect says about Monid's own
         * account rewritten: 401 and 403 (the key), 402 (the balance) and a
         * 429 for the month's limit of the plan (`payload.window` month, or
         * an `upgrade_url`) would read as the caller's own, so they answer a
         * neutral 503 with the vendor status kept. Every other status is
         * relayed as sent, a 429 for calls too close together included.
         */
        start: async ({ data, utils, logger }) => {
            const res = await utils.request();
            const limit = (name: string) =>
                utils.json.optionalGet(res.body, `$.errors[0].payload.${name}`);
            const planLimit = res.status === 429 &&
                (limit("window") === "month" ||
                    typeof limit("upgrade_url") === "string");
            if (![401, 402, 403].includes(res.status) && !planLimit) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            logger.error(
                "GetProspect refused Monid's account (401/403 key, 402 " +
                    "balance, 429 plan limit): answered as unavailable, " +
                    "zero usage",
                { url: data.request.url, providerHttpStatus: res.status },
            );
            return {
                kind: "COMPLETED",
                httpStatus: 503,
                providerHttpStatus: res.status,
                output: {
                    success: false,
                    data: null,
                    errors: [{
                        name: "PROVIDER_UNAVAILABLE",
                        message: "The provider could not run this call right " +
                            "now. You were not charged; try again later.",
                    }],
                },
            };
        },
    },
    usage: {
        /** One pool per thing GetProspect prices apart. */
        credits: {
            email_find: { label: "emails found" },
            email_verify: { label: "email verdicts" },
            person: { label: "people enriched" },
            company: { label: "companies enriched" },
            phone: { label: "phone numbers found" },
            search: { label: "search results" },
        },
    },
    output: {
        /** Every caller shares one GetProspect workspace, so what speaks of
         *  that workspace is removed: its balance (`metadata.credits`), its
         *  lists (`saved`) and whether it paid for a value before
         *  (`revealed`). Everything else is relayed as sent. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(
                utils.json.pluck(data.output, "$.metadata.credits").rest,
                ["saved", "revealed"],
            ),
        /** `{success: false, data, metadata, errors: [{name, message,
         *  payload}]}` as `{message, error_code, raw}`. A validation error
         *  names the field, and often the accepted values, in `payload`,
         *  which stays under `raw`. `data` is left out: a phone miss carries
         *  the person's profile there, which people/enrich charges for. */
        fromError: ({ data, utils }) => {
            const raw = utils.json.pluck(
                utils.json.pluck(data.output, "$.metadata.credits").rest,
                "$.data",
            ).rest;
            const errors = utils.json.optionalGet(raw, "$.errors");
            const first = Array.isArray(errors) && errors.length > 0
                ? errors[0]
                : null;
            const message = utils.json.optionalGet(first, "$.message");
            const name = utils.json.optionalGet(first, "$.name");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "GetProspect API error",
                ...(typeof name === "string" ? { error_code: name } : {}),
                raw,
            };
        },
    },
});
