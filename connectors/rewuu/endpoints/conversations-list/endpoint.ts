import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zConversationsListQuery } from "../../schema/common.ts";

/** GET /conversations — conversations, newest first. */
export default defineEndpoint({
    meta: {
        displayName: "List Conversations",
        summary: "List original conversations, newest first, one form's " +
            "only or since a date.",
        description: "A page of the conversations the business reads in its " +
            "Rewuu inbox, newest first, optionally one form's only or only " +
            "those that reached the business since a date and time. Each " +
            "conversation carries the questions the form asked, the " +
            "customer's own answers, the details the customer chose to " +
            "share, its status, its event, and the rules carried out. Pass " +
            "`next_cursor` back as `cursor` for the next page.",
        docsUrl: "https://rewuu.com/docs/api#conversations",
        categories: ["customer-feedback"],
        notes: [
            "A conversation the inbox does not show is not returned: " +
            "withdrawn, deleted, marked as junk or past its keeping.",
            "Every conversation names its product: `feedback` today. A " +
            "system built for feedback should take only that product.",
            "If a customer edits an answer after the end, the conversation " +
            "keeps its id but gets a new `response_id`.",
        ],
    },
    endpoint: "/conversations",
    request: { method: "GET", path: "/conversations" },
    input: { schema: { queryParams: zConversationsListQuery } },
});
