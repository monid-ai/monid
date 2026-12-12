import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /conversations/{conversation_id} — one conversation as it is now. */
export default defineEndpoint({
    meta: {
        displayName: "Get Conversation",
        summary: "Get one original conversation with every question and " +
            "answer.",
        description: "One conversation as the business reads it now: the " +
            "questions the form asked, the customer's own answers in order, " +
            "the details the customer chose to share, its status, its " +
            "event, and the rules carried out at their message positions.",
        docsUrl: "https://rewuu.com/docs/api#conversations",
        categories: ["customer-feedback"],
        notes: [
            "`conversation_id` goes in pathParams; an unknown id answers " +
            "404 `not_found`.",
            "A customer's withdrawal removes the conversation from this " +
            "read; GET /withdrawals names ids that were withdrawn.",
        ],
    },
    endpoint: "/conversations/{conversation_id}",
    request: { method: "GET", path: "/conversations/{conversation_id}" },
    input: {
        schema: {
            pathParams: z.strictObject({
                conversation_id: z.uuid().describe(
                    "The conversation's id (`data[].id` from " +
                        "GET /conversations).",
                ),
            }),
            queryParams: zNoQuery,
        },
    },
});
