import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /forms/options — the choices for this business. */
export default defineEndpoint({
    meta: {
        displayName: "Get Form Options",
        summary: "List the choices for a form: languages, tones, name " +
            "formats and rule sets.",
        description: "The choices `POST /forms` takes for this business. " +
            "`opening_question_languages`, `tones` and " +
            "`customer_name_formats` each list an id and a display name; " +
            "`rule_sets` lists each set's id, name, status (`live` or " +
            "`paused`) and `all_forms` flag. Requires `forms:read`.",
        docsUrl: "https://rewuu.com/docs/api#forms",
        categories: ["customer-feedback"],
        notes: [
            "Use the ids this call returns in a new form's " +
            "`opening_question_language`, `tone`, `customer_disclosure` and " +
            "`rules`.",
        ],
    },
    endpoint: "/forms/options",
    request: { method: "GET", path: "/forms/options" },
    input: { schema: { queryParams: zNoQuery } },
});
