import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailToPersonBody } from "./schema/inputs.ts";

/** POST /v1/email-to-person/single — reverse email lookup, served as
 *  `fiber#person/by-email` (the native Monid endpoint's name). */
export default defineEndpoint({
    meta: {
        displayName: "Reverse Email Lookup",
        summary: "Find the person and LinkedIn profile behind an email " +
            "address.",
        description: "Given a work or personal email address, find the " +
            "person behind it. Returns { output: { data: [profile] } } — " +
            "LinkedIn URL, name, headline, current company and title, work " +
            "history, education, and location, best match first (usually " +
            "one). If you also know the person's name or company, " +
            "fiber#person/match takes every signal and matches better.",
        docsUrl: "https://api.fiber.ai/ai-docs/reverseEmailLookup.md",
        categories: ["people-enrichment"],
        notes: [
            "Charged only when a person is found. An address with no match " +
            "answers an empty `data` and costs nothing. An address Fiber " +
            "rejects also costs nothing and carries the reason: a " +
            "disposable or anonymous domain answers an empty `data` with " +
            "a `rejection` { reason, message }, and an address that " +
            "cannot be resolved to a person (such as a junk username) " +
            "answers HTTP 404 with the reason.",
        ],
    },
    endpoint: "/person/by-email",
    request: { method: "POST", path: "/email-to-person/single" },
    input: { schema: { body: zEmailToPersonBody.strict() } },
    usage: {
        /** `emailToLinkedinUrl` — 2 credits per hit; a miss
         *  (`emailToLinkedinMiss`) is 0 on Fiber's card and in Fiber's
         *  usage ledger. One lookup per request whatever the number of
         *  profiles returned, so the quantity is 0 | 1. A receipt that
         *  says Fiber charged nothing counts 0. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "person found",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: () => ({ counts: { "RESULT": 1 } }),
        evidence: ({ data, utils }) => {
            const method = utils.json.optionalGet(
                data.output,
                "$.chargeInfo.method",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.chargeInfo.creditsCharged",
            );
            const free = method === "free" || method === "credits-refunded" ||
                charged === 0;
            const found =
                utils.json.optionalLen(data.output, "$.output.data") ??
                    0;
            return { counts: { "RESULT": !free && found > 0 ? 1 : 0 } };
        },
    },
});
