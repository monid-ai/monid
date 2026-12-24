import { z } from "zod";

/**
 * Mirror of the case resolve request (OpenAPI read 2026-12-13): exactly one
 * of `citations` or `text`. Written as a union of two closed objects
 * because a cross-field refine does not survive compilation to JSON Schema;
 * a body with both keys, or neither, matches no arm and is refused before
 * the wire.
 */
export const zInput = z.union([
    z.object({
        citations: z.array(z.string().min(1).max(200)).min(1).max(100)
            .describe(
                "Reporter citations, e.g. ['410 U.S. 113', '999 F.3d 1']. " +
                    "Write a hyphenated citation with spaces: '2019 Ohio " +
                    "1234', not '2019-Ohio-1234'. Returns one result per " +
                    "entry, in order (index). Send this or text.",
            ),
    }).strict(),
    z.object({
        text: z.string().min(1).max(200_000).describe(
            "A document to check, such as a brief: every case citation in " +
                "it is found and resolved, short forms ('Id.', '550 U.S. at " +
                "556') included. Up to 200,000 characters and 300 distinct " +
                "citations (upstream answers 422 past that). Remove client " +
                "names and confidential facts first. Send this or citations.",
        ),
    }).strict(),
]);
