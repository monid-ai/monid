import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zFeedbackListQuery } from "../../schema/common.ts";

/** GET /withdrawals — conversations customers withdrew, for 90 days. */
export default defineEndpoint({
    meta: {
        displayName: "List Withdrawals",
        summary: "List conversations customers withdrew in the last 90 " +
            "days.",
        description: "The conversations customers withdrew, newest first, " +
            "for 90 days: each one's id, its product, its form's id and " +
            "when it was withdrawn. Use it to remove what your systems kept " +
            "of those conversations; ids and times only, never what the " +
            "customer wrote. Pass `next_cursor` back as `cursor` for the " +
            "next page.",
        docsUrl: "https://rewuu.com/docs/api#conversations",
        categories: ["customer-feedback"],
        notes: [
            "Record an id as withdrawn first, then delete your copy; a " +
            "conversation.finished or conversation.updated notice sent " +
            "just before a withdrawal can arrive after it.",
            "A withdrawal whose conversation was deleted since drops out " +
            "of the list.",
        ],
    },
    endpoint: "/withdrawals",
    request: { method: "GET", path: "/withdrawals" },
    input: { schema: { queryParams: zFeedbackListQuery } },
});
