import { z } from "zod";
import { type Json, zJson } from "@shared/core";

/**
 * `POST /public_templates/{slug}/render`, from
 * https://pressa.dev/openapi.json (`renderPublicTemplate`).
 *
 * `data` is open by nature: each document type has its own schema, which
 * `#public_templates/{slug}` returns. Pressa checks the data against it and
 * names every missing or mistyped field, before compiling and at no charge.
 */
export const zPressaRenderBody = z.object({
    data: z.record(z.string(), zJson as z.ZodType<Json>).describe(
        "Values for the template's fields, matching the `schema` that " +
            "reading the template returns.",
    ),
    color: z.string().min(1).optional().describe(
        "One of the template's `colors`, e.g. 'navy'. Defaults to the " +
            "first one.",
    ),
}).strict();
