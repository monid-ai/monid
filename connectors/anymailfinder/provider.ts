import { defineProvider, presets } from "@shared/core";

/**
 * Anymail Finder (anymailfinder.com) - B2B work-email finding and
 * verification. Five endpoints against `https://api.anymailfinder.com/v5.1`,
 * the API key raw in `Authorization` (no scheme prefix), billed in Anymail
 * Finder credits (one pool for finds, verifications and reverse lookups -
 * v5.1 `GET /account` `credits_left`).
 *
 * Every address a find returns was checked live over SMTP before the
 * response, catch-all domains included. Billing follows Monid's hosted
 * connector: an endpoint bills one result only when Anymail Finder found
 * something AND its receipt `credits_charged` is not 0. Found means
 * `email_status` `valid` (person, decision maker), a non-empty
 * `valid_emails` (company), `email_status` `valid` or `invalid` (verify) or
 * `person_status` `found` (reverse lookup). A miss, `blacklisted`, a
 * `risky` verdict (free to callers although Anymail Finder's docs still
 * charge it) and any status not listed bill nothing; a receipt of 0 is
 * Anymail Finder's free 30-day repeat. A found answer without a usable
 * receipt still bills: a missing receipt is unknown, not free.
 *
 * `credits_charged` is Anymail Finder's receipt to the account.
 * `consolidate` removes it from the output and claims it only on an answer
 * that bills, as a number above 0 (mrscraper's posture): the run settles
 * what Anymail Finder charged, and a receipt off the card shows as
 * `usage.mismatch`. A miss, a risky verdict, a 30-day repeat and a missing
 * receipt claim nothing, so the endpoint's evidence (1 or 0) is the bill.
 *
 * A 401 (the account's key) or 402 (the account's credits) is about the
 * account, not the caller: `lifecycle.start` answers both 503
 * `provider_unavailable` with no vendor text, the vendor status kept, and
 * logs an ERROR.
 */
export default defineProvider({
    name: "anymailfinder",
    meta: {
        displayName: "Anymail Finder",
        summary: "Find and verify B2B work emails, checked live over " +
            "SMTP; misses are free.",
        description: "Verified work emails for agents: find a person's " +
            "address from their name and company or a LinkedIn URL, find " +
            "the decision maker in a department at a company, list the " +
            "verified addresses at a company, verify an address you hold, " +
            "and find the person behind an email. Every address returned " +
            "was checked live over SMTP, catch-all domains included; " +
            "misses are free.",
        homepageUrl: "https://anymailfinder.com",
        docsUrl: "https://anymailfinder.com/email-finder-api/docs",
        categories: ["people-enrichment"],
        notes: [
            "Errors are `{error, message}`: a 400 `bad_request` names the " +
            "missing or invalid field and passes through, at zero usage. A " +
            "problem with the provider's own Anymail Finder account (401, " +
            "402) answers 503 `provider_unavailable`: retry later.",
            "Lookups run live over SMTP and most answer in a few seconds. A " +
            "find or verify still waiting after 180 s, or a reverse lookup " +
            "after 90 s, is stopped, at zero usage.",
        ],
    },
    auth: { inject: presets.auth.header("Authorization") },
    request: { baseUrl: "https://api.anymailfinder.com/v5.1" },
    // Reverse lookup's budget: its slowest of 46 calls measured on Monid's
    // hosted connector (2026-12-21..24) took 17.1 s. The finds and verify set
    // their own request 180 s / run 190 s (monid-services, design D6):
    // Anymail Finder asks for 180 s because greylisting or a slow mail server
    // holds a few lookups up to 3 minutes, and the run is 10 s longer so the
    // request timeout (zero usage) always fires before the run deadline.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    lifecycle: {
        /** The default relay, with Anymail Finder's refusals of the
         *  account rewritten (the mapsdataai shape): a 401 (key) or 402
         *  (credits) answers 503 with a neutral body and the vendor status
         *  kept. Passed through, a 401 would read as the caller's own key
         *  and a 402 says to buy credits at app.anymailfinder.com. Every
         *  other answer is relayed as is. */
        start: async ({ data, utils, logger }) => {
            const res = await utils.request();
            if (res.status === 401 || res.status === 402) {
                logger.error(
                    "Anymail Finder refused the account (401 key, 402 " +
                        "credits): answered as provider_unavailable, zero " +
                        "usage",
                    {
                        apiPath: data.request.url.replace(
                            /^https?:\/\/[^/]+/,
                            "",
                        ),
                        providerHttpStatus: res.status,
                    },
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 503,
                    providerHttpStatus: res.status,
                    output: {
                        error: "provider_unavailable",
                        message: "The provider is temporarily unavailable. " +
                            "Please try again later.",
                    },
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
    usage: {
        /** ONE pool: Anymail Finder credits - finds, verifications and
         *  reverse lookups draw on the same balance. */
        credits: { default: { label: "Anymail Finder credits" } },
        /** `credits_charged` leaves every output. It is the claim only on
         *  an answer that bills and only as a number above 0: a verified
         *  address (`email_status` `valid`), a company answer with
         *  `valid_emails` (judged by that list alone, though it carries
         *  `email_status` too), a person behind an address
         *  (`person_status` `found`). Any other answer claims nothing, so
         *  the evidence fold settles. `verify-email` overrides this with
         *  its own billed verdicts, `valid` and `invalid`. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.credits_charged",
            );
            const validEmails = utils.json.optionalGet(rest, "$.valid_emails");
            const billed = Array.isArray(validEmails)
                ? validEmails.length > 0
                : utils.json.optionalGet(rest, "$.email_status") === "valid" ||
                    utils.json.optionalGet(rest, "$.person_status") === "found";
            return {
                credits: {
                    ...(billed && typeof value === "number" && value > 0
                        ? { default: value }
                        : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** Anymail Finder's error envelope `{error, message}` (and the
         *  neutral body `lifecycle.start` answers for the account's 401 and
         *  402) → `{message, error_code, raw}`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(data.output, "$.message");
            const code = utils.json.optionalGet(data.output, "$.error");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Anymail Finder API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                raw: data.output,
            };
        },
    },
});
