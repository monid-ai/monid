import { z } from "zod";

/**
 * stackoverflow/questions/get 1.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/stackoverflow/questions/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zStackoverflowQuestionsGetOptions = z.strictObject({
    "question": z.union([z.string(), z.number().int()]).describe(
        'The question: its id (11227809), its page (https://stackoverflow.com/questions/11227809/...), its short link (https://stackoverflow.com/q/11227809), or the link of one of its answers (https://stackoverflow.com/a/11227902, whose question is found first). Examples: "https://stackoverflow.com/questions/11227809/why-is-processing-a-sorted-array-faster-than-processing-an-unsorted-array", 11227809.',
    ),
});
