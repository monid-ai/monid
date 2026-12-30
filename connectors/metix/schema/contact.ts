import { z } from "zod";

/** The people a contact call asks about. Metix needs at least one of the two
 *  identifiers per person, a cross-field rule that cannot compile, so it is
 *  in each endpoint's `meta.notes`. */
export const zContactPeople = (max: number) =>
    z.array(
        z.object({
            linkedin_url: z.string().max(512).nullable().describe(
                "LinkedIn profile URL. Region subdomains, query strings and " +
                    "trailing slashes are normalized.",
            ).optional(),
            profile_id: z.string().min(1).max(128).nullable().describe(
                "Profile ID from a Metix people search, unchanged. Ignored " +
                    "when linkedin_url is also given.",
            ).optional(),
        }).strict(),
    ).min(1).max(max).describe(
        `People to ask about, 1 to ${max} per request.`,
    );

/** The contact kinds. A closed list on purpose, unlike the field vocabulary:
 *  each kind is a billed line with its own price, so one this connector does
 *  not know could not be estimated. */
export const zContactFields = z.array(
    z.enum(["personal_email", "work_email", "phone"]),
).min(1).describe(
    "Which kinds to ask about: personal_email, work_email, phone.",
);
