import { z } from "zod";

/**
 * stackoverflow/questions/search 1.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/stackoverflow/questions/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zStackoverflowQuestionsSearchOptions = z.strictObject({
    "query": z.string().min(1).max(500).describe(
        'Words to search for, anywhere in a question (its title, its text, its tags), as Stack Overflow\'s own search reads them. Example: "httpx timeout".',
    ).optional(),
    "tags": z.array(z.string().regex(new RegExp("^[A-Za-z0-9#+.\\-]{1,35}$")))
        .min(1).max(5).describe(
            'Tags the questions must have, all of them (python and asyncio: the questions tagged both), as Stack Overflow writes them (python, c++, asp.net-core). A question has at most five. Example: ["python","python-asyncio"].',
        ).optional(),
    "excluded_tags": z.array(
        z.string().regex(new RegExp("^[A-Za-z0-9#+.\\-]{1,35}$")),
    ).min(1).max(10).describe(
        'Tags the questions must not have, none of them. Needs another criterion beside it (words, tags...). Example: ["django"].',
    ).optional(),
    "title": z.string().min(1).max(500).describe(
        'Words the question\'s title must hold, whole, side by side and in this order: `connection pool` finds "Connection pool is full", not "Pool of connections"; `timeout` does not find "ReadTimeout". To find a subject, `query` reaches further. Example: "connection pool".',
    ).optional(),
    "body": z.string().min(1).max(500).describe(
        'Words the question\'s text must hold, whole, side by side and in this order (`read timeout`, not `timeout read`). To find a subject, `query` reaches further. Example: "read timeout".',
    ).optional(),
    "user": z.union([z.number().int(), z.string()]).describe(
        "The questions of one author: their user id on Stack Overflow (22656), or the address of their profile (https://stackoverflow.com/users/22656/...). Example: 22656.",
    ).optional(),
    "mentions_url": z.string().min(1).max(500).describe(
        'A link that the question or one of its answers holds; `*` stands for any part of it (https://github.com/encode/httpx*). Example: "https://github.com/encode/httpx*".',
    ).optional(),
    "has_accepted_answer": z.boolean().describe(
        "True for the questions with an accepted answer only, false for those without. Both when left out.",
    ).optional(),
    "is_closed": z.boolean().describe(
        "True for the closed questions only (duplicates, off-topic...), false for the open ones. Both when left out.",
    ).optional(),
    "is_migrated": z.boolean().describe(
        "True for the questions moved from Stack Overflow to another Stack Exchange site only, false for the others. Both when left out.",
    ).optional(),
    "has_notice": z.boolean().describe(
        "True for the questions with a moderator's notice only (a lock, a call for better answers...), false for the others. Both when left out.",
    ).optional(),
    "is_wiki": z.boolean().describe(
        "True for the community wiki questions only, false for the others. Both when left out.",
    ).optional(),
    "answers_min": z.number().int().min(0).describe(
        "The questions with at least this many answers. Example: 1.",
    ).optional(),
    "views_min": z.number().int().min(0).describe(
        "The questions viewed at least this many times. Example: 1000.",
    ).optional(),
    "created_after": z.string().describe(
        'The questions asked from this date on (2024-01-31, from its midnight UTC) or from this instant (2024-01-31T12:00:00Z). Example: "2024-01-01".',
    ).optional(),
    "created_before": z.string().describe(
        'The questions asked before this date (before its midnight UTC: 2025-02-01 keeps January 31 whole) or this instant. A month is its first day in `created_after` and the next month\'s here: 2025-01-01 and 2025-02-01. Example: "2025-01-01".',
    ).optional(),
    "sort": z.enum(["relevance", "newest", "activity", "votes"]).describe(
        'The order of the questions: relevance, Stack Overflow\'s own search order; newest, the latest asked first; activity, the latest answered, commented or edited first; votes, the highest scored first among every question that matches, however loosely (with `query`, popular questions that only mention the words come first). For the most voted on a subject, sort by relevance and compare their `score`. Default: "relevance".',
    ).optional(),
    "order": z.enum(["desc", "asc"]).describe(
        'The sort\'s direction, desc as each sort says or asc to reverse it (the oldest first, the lowest scored first). Default: "desc".',
    ).optional(),
    "page": z.number().int().min(1).max(25).describe(
        "The page to start at, 100 questions a page; `next` goes on from there, to page 25. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
