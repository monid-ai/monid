import { z } from "zod";

/** The path parameter of the two calls about one template. */
export const zTemplateSlugPathParams = z.object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).describe(
        "Template slug from the template list, e.g. 'invoice' or " +
            "'modern-resume'.",
    ),
}).strict();
