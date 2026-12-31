import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailVerifyBody } from "./schema/inputs.ts";

/** POST /email/verify: can one address receive mail. */
export default defineEndpoint({
    meta: {
        displayName: "Verify Email",
        summary: "Check whether one email address can receive mail.",
        description:
            "One address in, its deliverability out: valid (the mailbox accepts mail), invalid (it does not exist), accept_all (the domain accepts every address, so the mailbox cannot be confirmed) or unknown (no conclusive answer, free). Also says whether the domain is a free mail provider and names its mail host. The check runs live and can take over a minute. Suited for cleaning a list before sending. To discover an address, use getprospect#email/find: what it returns is already verified.",
        docsUrl: "https://getprospect.com/api-docs/email-verifier",
        categories: ["people-enrichment"],
        notes: ["Charged for valid, invalid and accept_all. unknown is free."],
    },
    request: { method: "POST", path: "/email/verify" },
    input: { schema: { body: zEmailVerifyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "definitive verdicts",
            description:
                "verdicts of valid, invalid or accept_all (unknown counts zero)",
            consumes: { credit: "email_verify", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const status = utils.json.optionalGet(data.output, "$.data.status");
            const billed = status === "valid" || status === "invalid" ||
                status === "accept_all";
            return { counts: { RESULT: billed ? 1 : 0 } };
        },
    },
});
