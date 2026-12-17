import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zFormsListQuery } from "../../schema/common.ts";

/** GET /forms — the business's forms, newest first. */
export default defineEndpoint({
    meta: {
        displayName: "List Forms",
        summary: "List the business's forms, newest first, with " +
            "links and settings.",
        description: "A page of the business's forms, newest first. " +
            "Each form carries its id, product (`feedback`), name, purpose, " +
            "link (null until published), status, created time, first " +
            "question language, tone, customer details policy, validity, " +
            "response limit and rule sets. Pass `next_cursor` back as " +
            "`cursor` for the next page; it is null on the last one.",
        docsUrl: "https://rewuu.com/docs/api#forms",
        categories: ["customer-feedback"],
        notes: [
            "Every form names its product: `feedback` today. A system built " +
            "for feedback should take only that product.",
            "A form's `link` is null until the form is published.",
        ],
    },
    endpoint: "/forms",
    request: { method: "GET", path: "/forms" },
    input: {
        schema: {
            queryParams: zFormsListQuery,
        },
    },
});
