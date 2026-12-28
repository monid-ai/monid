import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { pollJob, submitJob } from "../../schema/job-lifecycle.ts";
import { zEmailLookupBody } from "./schema/inputs.ts";

/** POST /v1/creators/email-lookup — Find creators by email */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Creator Email Lookup",
        summary:
            "The Instagram, TikTok and YouTube creators behind up to 25 email addresses.",
        description: "Reverse lookup: find the Instagram, TikTok and YouTube " +
            "profiles linked to up to 25 email addresses, such as a contact " +
            "list, a CRM export or a signup list. One email can match " +
            "profiles on several platforms. Emails that match nobody are " +
            "listed in unmatched and cost nothing. Usually a few seconds.",
        docsUrl:
            "https://api.leewou.com/docs#tag/analyses/POST/v1/creators/email-lookup",
        categories: [
            "influencers",
            "instagram",
            "tiktok",
            "youtube",
            "people-enrichment",
        ],
        notes: [
            "4 credits per matched email; unmatched emails are free.",
        ],
    },
    request: { method: "POST", path: "/creators/email-lookup" },
    input: { schema: { body: zEmailLookupBody } },
    /** Leewou tries an email lookup on up to three backends, 3 minutes each,
     *  before it fails the job: 10 minutes covers the slowest case. */
    timeouts: { requestMs: 30_000, runMs: 600_000, pollMs: 3_000 },
    lifecycle: { start: submitJob, poll: pollJob },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "matched emails",
            description: "4 Leewou credits per email that matches a creator",
        },
        /** Every email matching, at Leewou's published 4. Leewou merges
         *  duplicates and charges matches only, so this is a ceiling. */
        estimate: ({ data }) => ({
            counts: { CREDIT: 4 * data.input.body.emails.length },
        }),
    },
});
