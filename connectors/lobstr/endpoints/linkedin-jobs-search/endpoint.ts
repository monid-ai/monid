import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zLinkedinJobsSearchOptions } from "./schema/inputs.ts";

/**
 * linkedin/jobs/search 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/linkedin/jobs/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn: Search jobs",
        summary:
            "One page of a LinkedIn job search, 10 jobs, each as its card shows it: the title, the company, the place, the day it was posted and what LinkedIn puts forward of it, read signed out of LinkedIn.",
        description:
            'You need the jobs LinkedIn lists for a search: by words (a title, a skill, and LinkedIn\'s AI search also reads "remote", "senior" or "contract" in them), in a place (a country, a city and the miles around it, or Worldwide), posted within a time (the past hour, day, week, month), at given companies, with Easy Apply, or with fewer than 10 applicants. Each job comes with its id, its link, the company (name, page, logo), the place, the day it was posted, and the line LinkedIn puts under it (Actively Hiring, Be an early applicant, a benefit). For a job\'s description, pay range, applicants and criteria (seniority, employment type, industries), pass its `id` to lobstr#linkedin/jobs/get. Follow `next` for the following page: a search goes to 100 pages of 10, 1,000 jobs; narrow it (a place, `posted_within_seconds`, companies) to see further. The list moves while it is read: a job posted meanwhile pushes the others down, so a page can repeat a job of the one before; keep each `id` once.',
        docsUrl: "https://docs.lobstr.io/operations/linkedin/jobs/search",
        categories: ["jobs", "linkedin"],
        notes: [
            "1 credit a call, one page of 10 jobs. An empty page and a failed call are free.",
        ],
    },
    endpoint: "/linkedin/jobs/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLinkedinJobsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: ids, url, title, company, location, posted_date, posted_ago, is_new, highlight, source_url, observed_at.',
                ).optional(),
                limit: zLimit,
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
                operation: "jobs/search",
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
