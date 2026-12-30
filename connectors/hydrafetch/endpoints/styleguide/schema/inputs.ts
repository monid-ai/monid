import { z } from "zod";

const zStyleguideQuery = z.object({
    domain: z.string().min(1).optional().describe(
        "Read the design system from this domain's homepage. Send this or " +
            "url.",
    ),
    url: z.string().min(1).optional().describe(
        "Read one page instead of the homepage, for a section styled " +
            "differently.",
    ),
    maxAge: z.number().min(0).optional().describe(
        "Accept a stored result no older than this many milliseconds; 0 " +
            "reads the page fresh.",
    ),
}).strict();

export const zStyleguideQueryParams = z.union([
    zStyleguideQuery.required({ domain: true }),
    zStyleguideQuery.required({ url: true }),
]);
