import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zContactEmailVerifyBody } from "./schema/inputs.ts";
import {
    contactJobLifecycle,
    contactJobReceipt,
    contactJobTimeouts,
} from "../../schema/contact-job.ts";

/**
 * POST /v2/contact/email/verify: whether one address can receive mail.
 *
 * The same asynchronous contact job as `contact/email` (schema/
 * contact-job.ts): an idempotent submit, a long-polled
 * `GET /v2/webhooks/{webhookId}`, and the poll's `data.creditsConsumed`
 * settling the run. Upstream bills 1 credit per verdict, an `invalid`
 * verdict included, and refunds a check that fails before its verdict
 * (the job ends `errored`, settled here as a zero-billed 502).
 */
export default defineEndpoint({
    meta: {
        displayName: "Verify Email",
        summary: "Check whether an email address can receive mail before " +
            "you send: valid, risky, invalid or unknown. 1 credit per " +
            "verdict.",
        description: "Verify one email address and get its deliverability " +
            "verdict in `data.result.status`: `valid` (the address can " +
            "receive mail), `risky` (it may, for example on a catch-all " +
            "domain), `invalid` (it cannot) or `unknown` (the check was " +
            "inconclusive). The check runs asynchronously upstream; this " +
            "endpoint waits and returns the verdict. Reach for it to clean " +
            "a list before a campaign, to protect a sender's reputation, " +
            "or to confirm an address typed into a form or found " +
            "elsewhere. 1 credit per verdict, an `invalid` verdict " +
            "included; a check that fails before its verdict is refunded. " +
            "To find an address rather than check one, use " +
            "`reversecontact#v2/contact/email/work`.",
        docsUrl:
            "https://docs.reversecontact.com/endpoints/contact-email-verify",
        categories: ["people-enrichment"],
        notes: [
            "Billed on every verdict, `invalid` included: a verdict is " +
            "the result, not a miss.",
        ],
    },
    request: { method: "POST", path: "/v2/contact/email/verify" },
    input: { schema: { body: zContactEmailVerifyBody } },
    timeouts: contactJobTimeouts,
    lifecycle: contactJobLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "email verdict",
            description: "Reverse Contact credits net of refunds, as the " +
                "job's receipt reports them: 1 per verdict",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
        ...contactJobReceipt,
    },
});
