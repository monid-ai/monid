import { z } from "zod";

/** Mirrors the `params` of a Pull Insights `person_profile` job. */
export const zPersonProfileBody = z.strictObject({
    linkedin_url: z.string().url().optional(),
    email: z.string().email().optional(),
    person_id: z.string().optional(),
    phone: z.string().min(6).max(40).optional(),
});
