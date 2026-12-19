import { z } from "zod";

export const zPageUrl = z.string().min(1).max(2048).describe(
    "The page to read, http(s). A bare domain such as example.com is read " +
        "over https.",
);

export const zCountry = z.string().regex(/^[A-Za-z]{2}$/).describe(
    "ISO 3166 alpha-2 country code.",
);

export const zDomainList = z.array(z.string().min(1).max(253)).min(1).max(15);

export const zMaxAge = z.number().int().min(0).max(604_800_000).describe(
    "Accept a stored capture younger than this many milliseconds; 0 reads " +
        "the page live at the same price.",
);

export const zLocation = z.object({
    country: z.enum(["us", "de"]).optional().describe(
        "Country to read the page from: us or de.",
    ),
    languages: z.array(z.string().min(2).max(35)).min(1).max(10).optional()
        .describe("Preferred languages, such as en-US or de."),
}).strict().describe(
    "Read the page as a visitor from this country with these languages.",
);

/** Hydrafetch answers synchronously for 90 s, then hands back a job to
 *  poll. A budget under that keeps every call on this synchronous binding
 *  inside the answer; page reads send 80,000 when the caller sends none. */
export const MAX_TIMEOUT_MS = 80_000;

export const zTimeout = z.number().int().min(1_000).max(MAX_TIMEOUT_MS)
    .describe("Overall time budget in milliseconds, at most 80,000.");

export const zReadOptions = {
    maxAge: zMaxAge.optional(),
    onlyMainContent: z.boolean().optional().describe(
        "Keep only the main content, dropping navigation and boilerplate. " +
            "Default true.",
    ),
    preferStructure: z.boolean().optional().describe(
        "Keep headings, lists and tables as Markdown; good for marketing, " +
            "pricing and listing pages.",
    ),
    includeLinks: z.boolean().optional().describe(
        "Keep inline links in the Markdown.",
    ),
    render: z.boolean().optional().describe(
        "Always read the page in a browser after its scripts run. Default " +
            "false: a browser is used only when the page needs one.",
    ),
    waitFor: z.number().int().min(0).max(30_000).optional().describe(
        "Extra milliseconds to let the page settle before capture.",
    ),
    mobile: z.boolean().optional().describe("Read the page as a phone would."),
    timeout: zTimeout.optional(),
    location: zLocation.optional(),
};
