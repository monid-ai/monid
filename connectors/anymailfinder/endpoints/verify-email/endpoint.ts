import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zVerifyEmailBody } from "./schema/inputs.ts";

/** POST /verify-email - live deliverability check of one address. */
export default defineEndpoint({
    meta: {
        displayName: "Verify Email",
        summary: "Check whether an email address exists and accepts mail, " +
            "catch-all domains included.",
        description: "Run a live SMTP check on one address you already " +
            "hold. Returns email_status: valid (the mailbox accepts mail), " +
            "invalid (it does not exist or refuses mail) or risky (the " +
            "check could not decide), plus the mail provider (mx_domain, " +
            "mx_host), which shows addresses behind a security gateway. " +
            "Supports any domain, catch-all domains included. Suited for " +
            "cleaning a list before sending and protecting a sender's " +
            "bounce rate. Most lookups answer in seconds; a slow mail " +
            "server can take up to 3 minutes.",
        docsUrl: "https://anymailfinder.com/email-finder-api/docs/verify-email",
        categories: ["people-enrichment"],
        notes: [
            "0.2 credits for a valid or invalid verdict; a risky verdict " +
            "is free. Verifying the same address again through Monid " +
            "within 30 days is free.",
            "Addresses returned by the find endpoints were already " +
            "verified when they were returned.",
        ],
    },
    request: { method: "POST", path: "/verify-email" },
    input: { schema: { body: zVerifyEmailBody } },
    // Anymail Finder's 180 s for a slow mail server, run +10 s (provider.ts)
    timeouts: { requestMs: 180_000, runMs: 190_000 },
    usage: {
        /** 0.2 per `valid` or `invalid` verdict. A `risky` verdict is free
         *  to the caller although Anymail Finder's docs still charge it
         *  0.2: this endpoint's `consolidate` does not claim its receipt,
         *  so this fold (0) is the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "verifications",
            description: "valid or invalid verdicts (a risky verdict or a " +
                "30-day repeat counts zero)",
            consumes: { credit: "default", amount: 0.2 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** Billed = `email_status` is `valid` or `invalid`, unless the
         *  receipt is an explicit 0 (a 30-day repeat). A missing receipt
         *  still counts: it is unknown, not free. The bill when the
         *  receipt is not claimed; the cross-check (`usage.mismatch`) when
         *  it is. */
        evidence: ({ data, utils }) => {
            const status = utils.json.optionalGet(
                data.output,
                "$.email_status",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.credits_charged",
            );
            return {
                counts: {
                    RESULT: (status === "valid" || status === "invalid") &&
                            charged !== 0
                        ? 1
                        : 0,
                },
            };
        },
        /** The provider's receipt claim with this endpoint's billed
         *  verdicts, `valid` and `invalid` (the provider's rule claims a
         *  find's `valid` only): `credits_charged` leaves the output and
         *  is the claim on a billed verdict, as a number above 0. A risky
         *  verdict claims nothing. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.credits_charged",
            );
            const status = utils.json.optionalGet(rest, "$.email_status");
            return {
                credits: {
                    ...((status === "valid" || status === "invalid") &&
                            typeof value === "number" && value > 0
                        ? { default: value }
                        : {}),
                },
                output: rest,
            };
        },
    },
});
