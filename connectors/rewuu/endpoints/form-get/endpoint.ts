import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /forms/{form_id} — one form with its link, status and settings. */
export default defineEndpoint({
    meta: {
        displayName: "Get Form",
        summary: "Get one form with its link, status and settings.",
        description: "One form of the business: its link, status, " +
            "created time, first question language, tone, customer details " +
            "policy, validity, response limit and rule sets, including the " +
            "set ids that `POST /forms` takes back to copy the form.",
        docsUrl: "https://rewuu.com/docs/api#forms",
        categories: ["customer-feedback"],
        notes: [
            "`form_id` goes in pathParams; an unknown id answers 404 " +
            "`not_found`.",
        ],
    },
    endpoint: "/forms/{form_id}",
    request: { method: "GET", path: "/forms/{form_id}" },
    input: {
        schema: {
            pathParams: z.strictObject({
                form_id: z.uuid().describe(
                    "The form's id (`data[].id` from GET /forms).",
                ),
            }),
            queryParams: zNoQuery,
        },
    },
});
