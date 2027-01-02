import { z } from "zod";
import { type Json, Unit, UsageModelKind } from "@shared/core";
import { zPersonLinkedinUrl } from "./common.ts";

/**
 * Shared by the people finders (`POST /v2/people/<finder>`): one page of
 * people for one structured question, no AI. The vendor mirror is Village's
 * OpenAPI (https://api.village.ai/v2/docs/openapi.json, 2026-12-22).
 */

const zTitlePhrase = z.string().min(2).max(60);

export const zTitle = z.array(zTitlePhrase).min(1).max(10).describe(
    "Job title phrases, any of which the role must contain as whole words, " +
        "in any case: 'account executive' matches 'Senior Account " +
        "Executive, EMEA'.",
);

export const zDepartment = z.enum([
    "C-Suite",
    "Engineering & Technical",
    "Design",
    "Education",
    "Finance",
    "Human Resources",
    "Information Technology",
    "Legal",
    "Marketing",
    "Medical & Health",
    "Operations",
    "Sales",
    "Consulting",
]).describe("The department of the role.");

export const zSeniority = z.array(z.enum([
    "Owner",
    "Founder",
    "C-suite",
    "Partner",
    "VP",
    "Head",
    "Director",
    "Manager",
    "Senior",
    "Entry",
    "Intern",
])).min(1).max(11).describe("Seniority levels of the role, any of them.");

export const zTitleTiers = z.array(
    z.object({ titles: z.array(zTitlePhrase).min(1).max(50) }).strict(),
).min(1).max(10).describe(
    "Groups of job titles, best first. People matching the first group come " +
        "first, then the second fills the remaining places, and so on. " +
        "Replaces the seniority rule.",
);

/** Which company: Village takes exactly one of the two. */
export const companyFields = {
    company_domain: z.string().min(1).max(1000).describe(
        "The company's website domain or URL, e.g. stripe.com. Not a " +
            "company name.",
    ).optional(),
    company_linkedin_url: z.string().min(1).max(1000).describe(
        "The company's LinkedIn URL or its bare slug, e.g. " +
            "https://www.linkedin.com/company/stripe.",
    ).optional(),
};

/** Which school: Village takes exactly one of the two. */
export const schoolFields = {
    school: z.string().min(2).max(200).describe(
        "A school name, a short name ('MIT') or a group ('Ivy League').",
    ).optional(),
    school_linkedin_url: z.string().min(1).max(2048).describe(
        "The school's LinkedIn page URL (/school/ or /company/).",
    ).optional(),
};

export const educationFields = {
    major: z.array(z.string().min(1)).min(1).max(20).describe(
        "Majors, any of them, e.g. 'Computer Science'. Village has a fixed " +
            "list; a value outside it answers 422 with the accepted ones.",
    ).optional(),
    degree_level: z.array(z.enum([
        "Short-cycle tertiary",
        "Bachelor's",
        "Postgraduate award",
        "Master's",
        "Graduate Professional",
        "Doctorate",
    ])).min(1).max(6).describe("Degree levels, any of them.").optional(),
    graduation_year_min: z.number().int().min(1900).max(2100).describe(
        "The earliest graduation (end) year of the degree.",
    ).optional(),
    graduation_year_max: z.number().int().min(1900).max(2100).describe(
        "The latest graduation (end) year of the degree.",
    ).optional(),
};

/** Where the person lives now. */
export const placeFields = {
    country: z.string().min(2).max(100).describe(
        "Where the person lives now: a country name or ISO code.",
    ).optional(),
    city: z.string().min(2).max(100).describe(
        "Where the person lives now: a city name.",
    ).optional(),
};

export const pageFields = {
    limit: z.number().int().min(1).max(100).describe(
        "People to return on this page (1-100; Village's default 10). " +
            "Billed per person returned: 1 credit per 5 people, rounded up.",
    ).optional(),
    cursor: z.string().min(1).max(500).describe(
        "pagination.cursor from the previous page, sent back unchanged " +
            "with the same filters.",
    ).optional(),
};

export const zFinderPersonUrl = zPersonLinkedinUrl.min(2).max(2048);

/**
 * "People finders: 2 credits per 10 people returned, rounded up to a whole
 * credit; free when nobody matches" (price sheet, 2026-12-22): exactly
 * ceil(people / 5), the same fold as the two searches. Shared by the ten
 * finders that answer a page of people.
 */
export const finderUsage = {
    model: {
        kind: UsageModelKind.PER_UNIT,
        unit: Unit.RESULT,
        every: 5,
        label: "people",
        description: "people returned in data[]",
        consumes: { credit: "default", amount: 1 },
    },
    /** The caller-stated limit IS the result promise (design D25). */
    estimate: (
        { data }: { data: { input: { body: { limit: number } } } },
    ) => ({ counts: { RESULT: data.input.body.limit } }),
    /** People actually delivered: nobody matching is a 200 with an empty
     *  `data` array. 0 people, 0 credits. */
    evidence: ({ data }: { data: { output: Json } }) => {
        const body = data.output as { data?: Json } | null;
        const people = body?.data;
        return {
            counts: { RESULT: Array.isArray(people) ? people.length : 0 },
        };
    },
};

/** True of every finder that answers a page of people. */
export const finderNotes = [
    "Billed per person returned: 1 credit per 5 people, rounded up once per " +
    "call (2 credits per 10). Nobody matching is free.",
    "To page, send pagination.cursor back as cursor with the SAME filters.",
];
