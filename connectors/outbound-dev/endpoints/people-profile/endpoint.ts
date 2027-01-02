import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPersonProfileBody } from "./schema/inputs.ts";

/**
 * `POST /people/search` with `linkedinUrl` alone — one person's profile.
 *
 * The lookup half of outbound.dev's people search (the search half is
 * `outbound-dev#people/search`, which shares the native route, so this doc
 * declares its own `endpoint`). The caller sends only the profile URL:
 * `toRequest` states `limit: 1`, so one person at most is held and charged.
 *
 * BILLED PER ROW RETURNED, like the search: $0.002 when the profile is
 * found. A profile outbound.dev does not hold answers an empty `data` and
 * is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Look Up LinkedIn Profile",
        summary:
            "Get a person's title, company, location and job history from their LinkedIn profile URL.",
        description: "Look up one person by LinkedIn profile URL. The " +
            "answer's `data` holds that one person: full name, current " +
            "title, seniority, department, company (name, website, " +
            "LinkedIn page, industry and headcount), location, and, when " +
            "known, a summary, a profile picture and their job history with " +
            "dates. A profile that is not found answers an empty `data` and " +
            "costs nothing. The profile carries no email or phone: for " +
            "those, send the same `linkedinUrl` to " +
            "`outbound-dev#people/enrich/email` (Find Work Email) or " +
            "`outbound-dev#people/enrich/phone` (Find Phone Number). To " +
            "find people without a URL, use `outbound-dev#people/search`.",
        docsUrl: "https://docs.outbound.dev/api-reference/people/search-people",
        categories: ["people-enrichment"],
        notes: [
            "Charged only when the profile is found.",
            "When `job_end_date` is present the person has no current job: " +
            "the job fields describe their last one, which ended on that " +
            "date.",
        ],
    },
    endpoint: "/people/profile",
    request: { method: "POST", path: "/people/search" },
    input: {
        schema: { body: zPersonProfileBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, { limit: 1 }),
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.002 },
            label: "profile",
            description: "a profile found",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
    /** The workspace's own fields stay behind, as on the three searches
     *  (design D5): the same fn, interned once. */
    output: {
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "savedProfile",
                "savedBy",
                "linkedinConnectedAccountIds",
                "linkedinInvitationSentAccountIds",
                "isSaved",
                "custom_data",
            ]),
    },
});
