import { z } from "zod";
import { zCountry } from "../../../schema/common.ts";

export const zJobsSearchBody = z.object({
    query: z.string().min(1).max(300).describe(
        "Words to find in the job title, description or skills; every word " +
            "must appear.",
    ),
    location: z.string().min(1).max(200).optional().describe(
        "A city, region or country the job location must mention.",
    ),
    country: zCountry.optional().describe("Only jobs in this country."),
    remoteOnly: z.boolean().optional().describe("Only jobs marked remote."),
    visaSponsorship: z.boolean().optional().describe(
        "true keeps jobs whose posting says it sponsors a work visa, false " +
            "those that say it does not.",
    ),
    maxExperienceYears: z.number().int().min(0).max(30).optional().describe(
        "Only jobs asking for at most this many years of experience.",
    ),
    maxEducation: z.enum([
        "none",
        "high_school",
        "associate",
        "bachelor",
        "master",
        "phd",
    ]).optional().describe("Only jobs requiring at most this education."),
    postedWithinDays: z.number().int().min(1).max(365).optional().describe(
        "Only jobs posted in the last N days.",
    ),
    limit: z.number().int().min(1).max(100).optional().describe(
        "How many jobs to return, best matches first. Defaults to 10.",
    ),
    includeDescriptions: z.boolean().optional().describe(
        "Include each job's description when we have it.",
    ),
}).strict();
