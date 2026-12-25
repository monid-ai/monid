import { z } from "zod";
import { zProfile } from "../../../schema/common.ts";

const zCoverageQuestion = z.object({
    id: z.string().optional(),
    question: z.string().max(2000),
    kind: z.enum(["text", "choice", "file"]),
    options: z.array(z.string()).optional(),
    required: z.boolean().optional(),
    single: z.boolean().optional(),
    multi: z.boolean().optional(),
    section: z.enum([
        "standard",
        "custom",
        "location",
        "demographic",
        "compliance",
        "consent",
    ]).optional().describe("The part of the form the question sits in."),
});

/** JobsPipe `POST /v1/apply/coverage` request body (the vendor's OpenAPI
 *  of 2026-12-20). */
export const zJobsPipeCoverageBody = z.strictObject({
    profile: zProfile,
    url: z.string().optional().describe(
        "Read the form of this posting, then check it.",
    ),
    questions: z.array(zCoverageQuestion).min(1).max(300).optional()
        .describe("The questions you already have, 1 to 300."),
});
