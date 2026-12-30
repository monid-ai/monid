import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zJobPostingsQueryParams } from "./schema/inputs.ts";

// The vendor default page size (20, also the maximum) is materialized at
// the binding so the estimate is deducible (design D25).
const zBase = zJobPostingsQueryParams.extend({
    limit: zJobPostingsQueryParams.shape.limit.unwrap().default(20),
});

// Bloomberry requires at least one selector. The mirror stays optional-only;
// the binding intersects it with a union of arms, each requiring one
// selector, so a request with several selectors still matches.
const zBinding = zBase.and(
    z.union([
        z.object({ keyword: z.string() }),
        z.object({ domain: z.string() }),
        z.object({ normalized_job_titles: z.array(z.string()).min(1) }),
    ]),
);

/** GET /signals/jobs.json — job postings by keyword, title or company. */
export default defineEndpoint({
    meta: {
        displayName: "Bloomberry Job Postings Search",
        summary:
            "Job postings that mention a keyword or tool, across all companies.",
        description: "Search job postings whose title or full description " +
            "mentions a keyword or technology (e.g. companies hiring for " +
            "Snowflake, or jobs mentioning LLMs), across all companies, " +
            "for one company `domain`, or by normalized job title. Each " +
            "posting carries its title, normalized title, full " +
            "description, URL, posting date, location and remote flag, " +
            "and the company's domain, name, industry, headcount band and " +
            "HQ country. Filter by date range, active/remote only, company " +
            "size, industry, HQ country and job country. A hiring or " +
            "technology-intent signal: a company hiring for a tool uses " +
            "or is adopting it. Set limit 0 for a free total count, and " +
            "show_facets for free monthly counts (a hiring trend). Pages " +
            "of up to 20 via `next_token`; 0.2 credits per posting " +
            "returned.",
        docsUrl: "https://docs.bloomberry.com/reference/get_signals-jobs-json",
        categories: ["jobs", "technographics"],
        notes: [
            "At least one of `keyword`, `normalized_job_titles` or " +
            "`domain` is required.",
            "`countries` filters by the company's HQ country; " +
            "`region_countries` by where the job itself is located.",
        ],
    },
    request: { method: "GET", path: "/signals/jobs.json" },
    input: { schema: { queryParams: zBinding } },
    usage: {
        /** PER POSTING: 0.2 credits per job posting returned (published
         *  rate card); counts and facets (limit 0) are free. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "job postings",
            consumes: { credit: "default", amount: 0.2 },
        },
        /** The (defaulted) page size is the promise. */
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.queryParams.limit },
        }),
        /** Settle on the `jobs` array that came back. */
        evidence: ({ data, utils }) => ({
            counts: {
                "RESULT": utils.json.optionalLen(data.output, "$.jobs") ?? 0,
            },
        }),
    },
});
