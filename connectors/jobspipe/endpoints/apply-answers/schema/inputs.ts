import { z } from "zod";
import { zProfile } from "../../../schema/common.ts";

/** JobsPipe `POST /v1/apply/answers` request body (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeAnswersBody = z.strictObject({
    profile: zProfile,
    cvText: z.string().max(60000).optional().describe(
        "The CV as text, up to 60,000 characters.",
    ),
    job: z.object({
        title: z.string(),
        company: z.string(),
        description: z.string().max(30000).optional(),
    }).describe("The job applied to."),
    questions: z.array(z.object({
        ref: z.string().describe(
            "Your own id for the question. It comes back on the answer.",
        ),
        question: z.string().max(2000),
        kind: z.enum(["text", "textarea", "choice", "number"]),
        required: z.boolean().optional(),
        options: z.array(z.string()).optional().describe(
            "Needed for a choice.",
        ),
        maxLength: z.number().int().min(1).optional(),
    })).min(1).max(100).describe("The questions to answer, 1 to 100."),
});
