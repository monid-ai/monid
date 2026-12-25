import { z } from "zod";

/** JobsPipe `POST /v1/technologies/resolve` request body (the vendor's
 *  OpenAPI of 2026-12-20). */
export const zJobsPipeResolveBody = z.strictObject({
    names: z.array(z.string().min(1).max(200)).min(1).max(2000).describe(
        "Technology or product names as you have them, or vendor domains " +
            "such as okta.com. 1 to 2,000.",
    ),
});
