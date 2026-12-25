import { defineEndpoint } from "@shared/core";
import { zMaildignityCheckBody } from "./schema/inputs.ts";

/**
 * `POST /check` — Audit an email draft for tone, presumptuousness, and pushiness.
 */
export default defineEndpoint({
    meta: {
        displayName: "Audit Email Draft",
        summary:
            "Audit an email draft for tone, pushiness, and artificial phrasing.",
        description:
            "Evaluates an email draft against dignity and communication " +
            "standards. Returns an audit verdict (PASS, REVIEW, FAIL), a summary, " +
            "and, in 'full' mode, the flagged issues with exact snippets and " +
            "rewrites plus a repaired email body on REVIEW. 'fast' mode returns " +
            "only the verdict and the flagged rules.",
        docsUrl: "https://maildignity.com/docs",
        categories: ["decision-models"],
        notes: [
            "Costs 1 check credit per call in both 'full' and 'fast' mode.",
            "PASS: send the original draft as is.",
            "REVIEW: in 'full' mode, repaired_body contains the corrected email to send instead.",
            "FAIL: no repaired version is returned (repaired_body is null); route the draft to a person.",
        ],
    },
    request: { method: "POST", path: "/check" },
    input: {
        schema: {
            body: zMaildignityCheckBody.extend({
                mode: zMaildignityCheckBody.shape.mode.unwrap().default("full"),
            }),
        },
    },
});
