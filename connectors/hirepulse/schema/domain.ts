import { z } from "zod";

/** HirePulse company domain input, shared by the HirePulse endpoints. */
export const zDomainBody = z.object({
    domain: z.string().min(3).max(253).regex(
        /^(?!-)[A-Za-z0-9-]{1,63}(\.[A-Za-z0-9-]{1,63})+$/,
        "a bare hostname such as ramp.com",
    ).describe("Company website hostname only, e.g. ramp.com."),
});
