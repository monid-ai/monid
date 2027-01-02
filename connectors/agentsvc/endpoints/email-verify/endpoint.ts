import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zEmailVerifyBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/proxy/email-verify (flat $0.005 per successful call).
 *
 * Usage overrides the provider's placeholder PER_CALL with this service's
 * published price (https://agentsvc.io/api/v1/services/email-verify, `price_usdc`).
 * Estimate and evidence are compiler-synthesized (flat model).
 */
export default defineEndpoint({
    meta: {
        displayName: "agentsvc Email Verify",
        summary:
            "Check whether an email address exists by asking its mail server.",
        description:
            "Check whether an email address exists by asking its mail server (an " +
            "SMTP RCPT TO probe; no email is sent), on top of syntax, MX, " +
            "disposable and role-address checks. status is one of deliverable, " +
            "undeliverable (the mailbox does not exist), catch_all (the domain " +
            "accepts any address), risky (disposable or mailbox full) or unknown " +
            "(greylisting, or the server refused the check). The raw SMTP reply " +
            "is included. Results are cached for 6 hours. One address per call. " +
            "Use it before outreach, to clean lead lists or to block fake " +
            "sign-ups. Will not: send mail, or find an address for a person.",
        docsUrl: "https://agentsvc.io/services/email-verify.md",
        categories: ["email-verification"],
        notes: [
            "$0.005 per call. A failed call is not charged. Results are cached for 6 hours.",
        ],
    },
    endpoint: "/email-verify",
    request: { method: "POST", path: "/api/v1/proxy/email-verify" },
    input: { schema: { body: zEmailVerifyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});
