import { z } from "zod";

/**
 * `GET /v1/calendar` query params — a faithful mirror of Since.dev's
 * calendar filters (backend `src/routes/calendar.ts`, `pageQuery`).
 */
const KINDS = ["model", "api", "runtime"] as const;
const zDay = z.iso.date("Must be a calendar date in YYYY-MM-DD format");

export const zSinceCalendarQueryParams = z.object({
    provider: z.string().min(1).max(100).optional().describe(
        "Only this provider's entries. Example: anthropic, openai, nodejs.",
    ),
    kind: z.enum(KINDS).optional().describe(
        "Only models, APIs or runtimes. Every product with release lines " +
            "(languages, databases, frameworks, operating systems) is a " +
            "runtime here; `category` tells them apart.",
    ),
    category: z.string().max(100).optional().describe(
        "Only these categories, separated by commas: model, api, runtime, " +
            "language, framework, database, infrastructure, os, device, " +
            "software. Example: model,language.",
    ),
    within: z.string().regex(/^\d{1,4}d$/).optional().describe(
        "Only dates from today through this many days ahead. Example: 90d.",
    ),
    from: zDay.optional().describe(
        "Only dates from this day on. Left out: the last few weeks and " +
            "every date ahead. Example: 2026-01-01.",
    ),
    until: zDay.optional().describe(
        "Only dates up to and including this day. Example: 2027-01-31.",
    ),
    id: z.string().min(1).max(100).optional().describe(
        "One entry, by the id an earlier answer gave it.",
    ),
    path: z.string().max(300).regex(/^\/calendar(\/[a-z0-9.-]+)+\/?$/)
        .optional().describe(
            "An address on since.dev: that page's entry and its variants. " +
                "Example: /calendar/openai/gpt-4o, or /calendar/openai for " +
                "all of a provider's entries.",
        ),
    limit: z.number().int().min(1).max(500).optional().describe(
        "Entries per page, 1 to 500 (100 when left out).",
    ),
    cursor: z.string().max(500).optional().describe(
        "The nextCursor of the previous page.",
    ),
}).strict();
