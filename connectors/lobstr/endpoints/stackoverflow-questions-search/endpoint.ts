import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zStackoverflowQuestionsSearchOptions } from "./schema/inputs.ts";

/**
 * stackoverflow/questions/search 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/stackoverflow/questions/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Stack Overflow: Search questions",
        summary:
            "One page of a Stack Overflow search, up to 100 questions, each whole: its text, every answer and every comment, the votes, views, tags, authors, and why it is closed when it is.",
        description:
            "You need what Stack Overflow's developers asked and answered about something: search its questions by words, by tags (every tag given), by words of the title or the body, by author, by a link they hold, by date, by how many answers or views they have, or by whether they are answered, closed, migrated or community wiki. Each question comes whole in the same call: its text in HTML and in Markdown, every answer (the accepted one says so) and every comment of both, with their scores, dates, authors and licence; no other call is needed to read them. Sort by relevance (Stack Overflow's own search), newest, latest activity or votes. Follow `next` for the following page: a search goes to 25 pages of 100, 2,500 questions; narrow it by dates (`created_after`, `created_before`) to go further. For one question you already have, by its id or its link, use lobstr#stackoverflow/questions/get.",
        docsUrl:
            "https://docs.lobstr.io/operations/stackoverflow/questions/search",
        categories: ["stackoverflow"],
        notes: [
            "1 credit a call, one page of up to 100 questions, each whole with its answers and comments. An empty page and a failed call are free.",
        ],
    },
    endpoint: "/stackoverflow/questions/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zStackoverflowQuestionsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: ids, url, share_url, title, tags, body_html, body_markdown, score, upvote_count, downvote_count, favorite_count, view_count, answer_count, comment_count, is_answered, accepted_answer_id, close_vote_count, reopen_vote_count, delete_vote_count, created_at, last_activity_at, last_edited_at, owner, last_editor, closed, locked_at, protected_at, community_owned_at, bounty, notice, migrated_from, migrated_to, content_license, answers, comments, source_url, observed_at.',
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
                source: "stackoverflow",
                operation: "questions/search",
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
