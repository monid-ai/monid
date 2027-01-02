import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailsVerifyBody } from "./schema/inputs.ts";

/**
 * POST /v1/emails/verify — a deliverability verdict per address. One
 * verification data point per slot LeadIQ marks `charged: true` — the
 * response states its own charge per slot, so the count is read, not
 * inferred. A slot with no verdict, and the repeat of an address, are
 * `charged: false`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Verify Emails",
        summary:
            "Check the deliverability of 1-10 email addresses; billed per verdict.",
        description: "Up to ten email addresses in, one verdict per " +
            "address out, in the same order: `status` is Verified, " +
            "VerifiedLikely, Unverified or Invalid, and `charged` says " +
            "whether that address was billed. Suited to cleaning a list " +
            "before a send and to checking addresses found elsewhere. " +
            "Every verdict is billed, including one for an address " +
            "verified before; an address repeated in one call is " +
            "verified and billed once, and an address for which no " +
            "verdict could be reached carries no `status` and is free.",
        docsUrl: "https://data.leadiq.com/docs",
        categories: ["people-enrichment"],
        notes: [
            "The batch is priced as a whole: without credits for all of " +
            "it nothing runs and nothing is charged (402).",
            "A slot without `status` got no verdict and was not charged: " +
            "retry that address.",
            "A 502 after a timeout is the one error that may still have " +
            "been charged by LeadIQ. Do not blindly resend the batch.",
        ],
    },
    request: { method: "POST", path: "/v1/emails/verify" },
    input: { schema: { body: zEmailsVerifyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "addresses verified",
            consumes: { credit: "email_verification", amount: 1 },
        },
        /** Every address may get a verdict (a repeat makes this an upper
         *  bound). */
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.emails.length },
        }),
        /** LeadIQ's own per-slot receipt: count `charged: true`. */
        evidence: ({ data, utils }) => {
            const slots = utils.json.optionalGet(data.output, "$.data");
            let charged = 0;
            for (const slot of Array.isArray(slots) ? slots : []) {
                if (
                    slot !== null && typeof slot === "object" &&
                    !Array.isArray(slot) && slot.charged === true
                ) charged += 1;
            }
            return { counts: { "RESULT": charged } };
        },
    },
});
