import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJobsPipeCoverageBody } from "./schema/inputs.ts";

/** `POST /v1/apply/coverage` — which of a form's questions a candidate
 *  profile answers, by fixed rules. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Check Profile Coverage",
        summary: "Check which application questions a candidate profile " +
            "answers, free.",
        description:
            "Match a candidate profile against a form's questions with " +
            "fixed rules and no model; pay, age, gender and other " +
            "personal questions are always left to the person. Returns " +
            "whether the profile is ready, how many questions it answers, " +
            "each field's status and value, and the required questions a " +
            "person still has to answer. Supports a form read from a " +
            "posting URL or sent as a list of questions. Suited for " +
            "deciding which postings a candidate can apply to now. To " +
            "draft answers for the questions left, use " +
            "jobspipe#apply/answers.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/apply",
        categories: ["jobs"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "POST", path: "/apply/coverage" },
    input: {
        schema: { body: zJobsPipeCoverageBody },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
