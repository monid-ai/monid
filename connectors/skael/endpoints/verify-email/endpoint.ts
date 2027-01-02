import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zVerifyEmailBody } from "./schema/inputs.ts";

/** POST /api/enrichments/verify_email — deliverability of one address. */
export default defineEndpoint({
    meta: {
        displayName: "Verify Email",
        summary:
            "Check whether an email address accepts mail, with catch-all, role and disposable flags.",
        description: "Verify one email address down to the SMTP " +
            "conversation with its mail server and get a verdict before " +
            "you write to it: a numeric `code` (5 deliverable, 4 " +
            "catch-all, 7 unknown, 1/2/3/6 undeliverable), a status and a " +
            "reason, plus `is_deliverable`, `is_catch_all`, `is_role`, " +
            "`is_disposable` and `is_free_provider` flags. Suited for " +
            "cleaning a list before a send and for checking an address " +
            "an agent found or guessed.",
        docsUrl: "https://api.skael.de/docs/enrichments/verify-email",
        categories: ["people-enrichment"],
        notes: [
            "3 Skael credits per verification, whatever the outcome; an " +
            "unknown result (code 7) repeated from Skael's 24-hour cache " +
            "is free.",
            "Branch on `code`, not on `status`: the status wording varies " +
            "(e.g. `Invalid` for code 6).",
        ],
    },
    request: { method: "POST", path: "/api/enrichments/verify_email" },
    input: { schema: { body: zVerifyEmailBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "verification",
            description:
                "what the verification drew, as Skael's receipt totals it",
        },
        /** x-credits: 3 per verification. */
        estimate: () => ({ counts: { CREDIT: 3 } }),
    },
});
