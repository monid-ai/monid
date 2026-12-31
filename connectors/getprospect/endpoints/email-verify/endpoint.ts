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
        notes: [
            "Charged for valid, invalid and accept_all. unknown is free, and so is invalid for a string that is not an email address.",
        ],
    },
    request: { method: "POST", path: "/email/verify" },
    input: { schema: { body: zEmailVerifyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "definitive verdicts",
            description:
                "verdicts of valid, invalid or accept_all (unknown, and a string that is no address, count zero)",
            consumes: { credit: "email_verify", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** GetProspect answers `invalid`, free and unchecked, for a string that
         *  is no email address, and nothing in the answer tells it from a dead
         *  mailbox. So its own syntax rule (npm email-validator 2.0.4) is
         *  applied to the address it answers. */
        evidence: ({ data, utils }) => {
            const status = utils.json.optionalGet(data.output, "$.data.status");
            const email = utils.json.optionalGet(data.output, "$.data.email");
            const syntax =
                /^[-!#$%&'*+/0-9=?A-Z^_a-z{|}~](\.?[-!#$%&'*+/0-9=?A-Z^_a-z`{|}~])*@[a-zA-Z0-9](-*\.?[a-zA-Z0-9])*\.[a-zA-Z](-?[a-zA-Z0-9])+$/;
            const address = typeof email === "string" && email.length <= 254 &&
                syntax.test(email) && email.indexOf("@") <= 64 &&
                email.slice(email.indexOf("@") + 1).split(".")
                    .every((part) => part.length <= 63);
            const billed = status === "valid" || status === "accept_all" ||
                (status === "invalid" && address);
            return { counts: { RESULT: billed ? 1 : 0 } };
        },
    },
});
