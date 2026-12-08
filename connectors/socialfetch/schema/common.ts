import { z } from "zod";

/**
 * Fragments two or more Social Fetch endpoints share, mirrored from the
 * public OpenAPI spec (https://www.socialfetch.dev/openapi.json, read
 * 2026-12-08). Optionality only: no `.default()`, per the input fidelity
 * rule (design D25).
 */

/** `labels`: the free AI labels every list route in this connector takes. */
export const zLabels = z.boolean().describe(
    "Free AI labels on each row of the list: pass true to get them. Each " +
        "row gets labels: question, complaint, purchaseIntent and sponsored " +
        "(true or false) and sentiment (positive, neutral or negative). " +
        "Labels are model estimates and are never charged. The answer waits " +
        "up to 2.5 seconds for labels; a row not labelled by then has " +
        "labels: null. Vendor default: false.",
);

/** `{profile}` on the Instagram profile routes. */
export const zInstagramProfilePathParams = z.object({
    profile: z.string().min(1).describe(
        "Handle, profile URL or numeric user id.",
    ),
}).strict();

/** `{handle}` on the X (Twitter) profile routes. */
export const zTwitterHandlePathParams = z.object({
    handle: z.string().min(1).describe(
        "X (Twitter) profile handle without the leading @, or a numeric " +
            "user id.",
    ),
}).strict();

/** `by` on the X (Twitter) profile routes. */
export const zTwitterBy = z.enum(["id", "handle"]).describe(
    "Treat the path value as a handle or a numeric user id. Defaults to id " +
        "when the value is all digits.",
);
