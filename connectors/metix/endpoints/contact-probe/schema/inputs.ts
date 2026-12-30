import { z } from "zod";
import { zContactFields, zContactPeople } from "../../../schema/contact.ts";

/** POST /v1/contact/probe body. Strict, as the vendor declares it. */
export const zMetixContactProbeBody = z.object({
    people: zContactPeople(50),
    fields: zContactFields,
}).strict();
