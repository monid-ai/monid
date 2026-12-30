import { z } from "zod";
import { zContactFields, zContactPeople } from "../../../schema/contact.ts";

/** POST /v1/contact/unlock body. Strict, as the vendor declares it. */
export const zMetixContactUnlockBody = z.object({
    people: zContactPeople(25),
    fields: zContactFields,
    wait_ms: z.number().int().min(1000).max(30000).nullable().describe(
        "How long Metix may work before answering, 1000 to 30000 " +
            "milliseconds. A kind that has not resolved by then comes back " +
            "as pending, uncharged; a longer wait collects more in the " +
            "first answer.",
    ).optional(),
}).strict();
