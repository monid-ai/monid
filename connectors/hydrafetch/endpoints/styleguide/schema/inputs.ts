import { z } from "zod";

export const zStyleguideQueryParams = z.object({
    domain: z.string().min(1).max(253).optional().describe(
        "Read the design system from this domain's homepage. Send this or " +
            "url.",
    ),
    url: z.string().min(1).max(2048).optional().describe(
        "Read one page instead of the homepage, for a section styled " +
            "differently.",
    ),
    maxAge: z.number().int().min(0).optional().describe(
        "Accept a stored result no older than this many milliseconds; 0 " +
            "reads the page fresh.",
    ),
}).strict().refine((q) => q.domain !== undefined || q.url !== undefined, {
    message: "send domain or url",
});
