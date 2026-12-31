import { z } from "zod";

/** `GET /v1/traces/{id}/evidence/pack` path parameters. */
export const zEvidencePackPathParams = z.object({
    id: z.string().min(1).describe(
        "The id of a finished name trace, returned as `id` by " +
            "pressfront#traces. A story trace has no pack.",
    ),
});
