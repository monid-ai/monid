import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { startPaidRead } from "../../schema/paid-read.ts";
import { zCompaniesEmailsQueryParams } from "./schema/inputs.ts";

/** GET /companies/emails — one company's shared mailboxes. */
export default defineEndpoint({
    meta: {
        displayName: "List Japanese Company Mailboxes",
        summary: "List a Japanese company's representative and department " +
            "email addresses.",
        description: "List the shared mailboxes of one company in Japan: " +
            "representative (general) and department addresses, each with " +
            "its type, when it was last checked, and its source_url. " +
            "It never returns a person's address or name. Needs an Omakase " +
            "company id: get one from /companies/search, and read " +
            "email_counts in /companies/enrich to see how many " +
            "are on file.",
        notes: [
            "Each address returned costs 1 credit; an empty list is free.",
            "Many companies have no shared mailbox on file, so expect empty " +
            "lists.",
            "source_url is the page where the address was found, or the top " +
            "page of the same site when the page URL might contain a " +
            "person's name. The address may not appear on that top page.",
            "If the answer is lost on the way, the run ends with 502 " +
            "incomplete_answer instead of trying again. The provider may " +
            "have charged for that read, and charges again if you resend it.",
        ],
    },
    request: { method: "GET", path: "/companies/emails" },
    input: {
        schema: {
            // limit is required upstream too: it is the whole estimate
            queryParams: zCompaniesEmailsQueryParams,
        },
    },
    lifecycle: { start: startPaidRead },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "email addresses",
            description: "email addresses returned and charged",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.limit },
        }),
        // at 1 credit each, the charge is the number of addresses charged
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalNum(data.output, "$.credits_used") ??
                    0,
            },
        }),
    },
});
