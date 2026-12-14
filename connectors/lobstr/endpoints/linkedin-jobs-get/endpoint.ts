import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLinkedinJobsGetOptions } from "./schema/inputs.ts";

/**
 * linkedin/jobs/get 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/linkedin/jobs/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn: Get a job",
        summary:
            "One LinkedIn job whole: its description, the pay range its company gave, its applicant count, the seniority, employment type and industries, the benefits, and the company with its id, read signed out of LinkedIn.",
        description:
            "You have a LinkedIn job (its id from lobstr#linkedin/jobs/search, or its link) and need more than its card: the full description (HTML and plain text), the pay range the company gave LinkedIn (in numbers, with its period), the applicant count (61 applicants, Over 200, Be among the first 25), the seniority level, employment type and industries, the benefits LinkedIn lists, whether you apply on LinkedIn (Easy Apply) or on the company's site, and the company's id, which lobstr#linkedin/jobs/search takes to list its other jobs. The day a job was posted is on its card in lobstr#linkedin/jobs/search; here LinkedIn says how long ago. A job that does not exist, or no longer, is `not_found`.",
        docsUrl: "https://docs.lobstr.io/operations/linkedin/jobs/get",
        categories: ["jobs", "linkedin"],
        notes: [
            "1 credit a call, one job whole. A job no longer online and a failed call are free.",
        ],
    },
    endpoint: "/linkedin/jobs/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLinkedinJobsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: ids, url, title, company, location, posted_ago, is_new, applicants, easy_apply, pay, description_html, description_text, criteria, benefits, source_url, observed_at.',
                ).optional(),
                timeout_s: z.number().int().min(1).max(60).describe(
                    "Seconds to wait at most for the page (default 30, at most 60).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "linkedin",
                operation: "jobs/get",
            }),
        }),
    },
    timeouts: { requestMs: 70000, runMs: 70000 },
    usage: {
        /** 1 credit per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
