import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zContactFinderBody } from "../../schema/contact.ts";
import {
    contactJobLifecycle,
    contactJobReceipt,
    contactJobTimeouts,
} from "../../schema/contact-job.ts";

/**
 * Work-email preset over `POST /v2/contact/email` (design D22, the
 * contactout work/personal twins): `emailType` pinned to `professional`,
 * so discover ranks this doc for "find a work email" and shows one price.
 * Same job, lifecycle and receipt as `reversecontact#v2/contact/email`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Work Email",
        summary: "Find a person's work email from their LinkedIn URL, or " +
            "their name and company domain. 3 credits when found, free " +
            "when not.",
        description: "Find the professional (work) email address of one " +
            "person, from their LinkedIn profile URL or from their name " +
            "(`fullName`, or `firstName` and `lastName`) with their " +
            "company domain. The lookup runs asynchronously upstream, " +
            "typically in 15 seconds; this endpoint waits and returns the " +
            "finished result in `data.result` as `{value, type}`. Reach " +
            "for it for cold outreach, sales sequences and completing a " +
            "CRM contact. 3 credits when a work email is found; no " +
            "address found answers 404 and costs nothing. For a personal " +
            "address use `reversecontact#v2/contact/email/personal`; to " +
            "check that an address you already have can receive mail, " +
            "use `reversecontact#v2/contact/email/verify`.",
        docsUrl: "https://docs.reversecontact.com/endpoints/contact-email",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "A miss is a 404 with `code` `email-not-found` or " +
            "`person-not-found`, free.",
        ],
    },
    /** PUBLIC identity (design D22): shares upstream `/v2/contact/email`. */
    endpoint: "/v2/contact/email/work",
    request: { method: "POST", path: "/v2/contact/email" },
    input: {
        schema: { body: zContactFinderBody },
        // Pinned on the wire, not as a schema default: the engine does not
        // materialize a default inside the arms of a union.
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                ...(data.input.body as Record<string, string>),
                emailType: "professional",
            },
        }),
    },
    timeouts: contactJobTimeouts,
    lifecycle: contactJobLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "work email lookup",
            description: "Reverse Contact credits net of refunds, as the " +
                "job's receipt reports them: 3 when a work email is found",
        },
        estimate: () => ({ counts: { CREDIT: 3 } }),
        ...contactJobReceipt,
    },
});
