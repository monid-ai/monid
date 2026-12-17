import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zCreateFormBody } from "../../schema/forms.ts";
import { startWithIdempotencyKey } from "../../schema/idempotent-start.ts";

/** POST /forms — make and publish a form, returning its link. */
export default defineEndpoint({
    meta: {
        displayName: "Create Form",
        summary: "Make and publish a form, and return its link.",
        description: "Make and publish a form. A name and a purpose " +
            "are required; the first question language, tone, customer " +
            "details policy, validity dates, response limit and rule sets " +
            "are optional and take the ids `GET /forms/options` lists. The " +
            "answer is the saved form with its link: the form asks " +
            "follow-up questions based on what each customer writes. Needs " +
            "a full-access key (`forms:write`).",
        docsUrl: "https://rewuu.com/docs/api#forms",
        categories: ["customer-feedback"],
        notes: [
            "A run sends a UUID derived from its own identity as " +
            "`Idempotency-Key`; a retry of the " +
            "same run returns the form it already made rather than a " +
            "second one.",
            "Rewuu allows 30 tries at making a form an hour per key; the " +
            "plan's allowance still applies to responses.",
            "The link is ready to share as soon as the form is returned; a " +
            "scheduled form opens on `valid_from`.",
        ],
    },
    endpoint: "/forms/create",
    request: { method: "POST", path: "/forms" },
    input: {
        schema: {
            body: zCreateFormBody,
            queryParams: zNoQuery,
        },
    },
    lifecycle: { start: startWithIdempotencyKey },
});
