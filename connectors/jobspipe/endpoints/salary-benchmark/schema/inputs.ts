import { z } from "zod";
import { zOccupationCode, zWindowDays } from "../../../schema/common.ts";

const zBenchmarkFields = z.strictObject({
    occupation_code: zOccupationCode.optional(),
    title: z.string().min(2).max(120).optional().describe(
        "Matched against posting titles, e.g. data engineer. Four " +
            "characters or fewer (cto, rn) match only as a whole word. " +
            "Longer titles match as a case-insensitive substring, with no " +
            "wildcards.",
    ),
    country: z.string().regex(/^[A-Za-z]{2}$/).optional().describe(
        "ISO 3166-1 alpha-2 code, either case. Outside countries that use " +
            "the US dollar, postings that state pay in US dollars or with no " +
            "currency are left out.",
    ),
    city: z.string().min(2).max(80).optional().describe(
        'A city, e.g. "Austin". Matches postings whose city contains it, ' +
            'case ignored, so "New York" also takes "New York City". ' +
            "Pair it with country. The answer echoes it as city.",
    ),
    seniority: z.enum([
        "entry_level",
        "mid_level",
        "senior",
        "director",
        "executive",
        "entry",
        "mid",
        "lead",
        "exec",
    ]).optional().describe(
        "entry_level, mid_level, senior, director or executive, the values " +
            "a job's seniority reports. The older names entry, mid, lead " +
            "and exec mean the same levels. director covers directors and " +
            "lead, staff and principal roles.",
    ),
    window_days: zWindowDays,
});

/** JobsPipe `POST /v1/insights/salary/benchmark` request body (the
 *  vendor's OpenAPI of 2026-12-20): occupation_code, title or both, one arm
 *  each. */
export const zJobsPipeBenchmarkBody = z.union([
    zBenchmarkFields.required({ occupation_code: true }),
    zBenchmarkFields.required({ title: true }),
]);
