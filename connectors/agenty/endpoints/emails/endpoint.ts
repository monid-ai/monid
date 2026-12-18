import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailsBody } from "./schema/inputs.ts";

/**
 * `POST /emails` — email addresses published on up to ten pages.
 *
 * BILLING: 1 credit per requested URL — the published rate row is
 * "/v1/emails | Email addresses on a page, per URL | 1"
 * (agenty.com/llms-full.txt and agenty.com/pricing, 2026-12-16).
 * The vendor charges every URL in a successful request, including a page
 * that failed to load (it comes back with no emails and its status), so
 * estimate and evidence both count the request's `urls`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Emails",
        summary: "Collect the email addresses published on up to 10 pages.",
        description: "Fetch each page and return the unique email " +
            "addresses found in its HTML: `result` holds one `{url, " +
            "emails, status}` entry per requested page, in order. Pass a " +
            "site's contact, about, and team pages together to gather its " +
            "published addresses in one call.",
        notes: [
            "Pages are read with a plain HTTP fetch (10 second timeout), " +
            "not a browser: addresses added by JavaScript are not found.",
            "A page that fails to load still has its entry, with empty " +
            "`emails` and its HTTP status (or the error message) in " +
            "`status`, and is still charged.",
        ],
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/emails" },
    input: { schema: { body: zEmailsBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { PAGE: data.input.body.urls.length },
        }),
        evidence: ({ data }) => ({
            counts: { PAGE: data.input.body.urls.length },
        }),
    },
});
