import { z } from "zod";

/**
 * The single person-identification input, shared by every LeadIQ route that
 * takes a person (emails/find, phones/find). The vendor mirror: every
 * field optional.
 *
 * The CROSS-field rule — one of `personId`, `linkedinUrl`, `linkedinId`,
 * `email`, or a name together with a company — cannot survive compilation,
 * so it lives in each endpoint's `notes`; LeadIQ answers 400 (not charged)
 * when it is not met.
 */
const zClueCompany = z.object({
    companyId: z.string().min(1).describe(
        "LeadIQ company id, as returned by any company or person record.",
    ).optional(),
    domain: z.string().min(1).describe(
        "Company website domain, e.g. 'stripe.com'.",
    ).optional(),
    name: z.string().min(1).describe("Company name.").optional(),
    linkedinId: z.string().min(1).describe(
        "LinkedIn company id (the numeric id, not the URL).",
    ).optional(),
}).strict();

export const personClueShape = {
    personId: z.string().min(1).describe(
        "LeadIQ person id, as returned by any person record. The " +
            "strongest clue.",
    ).optional(),
    linkedinUrl: z.string().min(1).describe(
        "LinkedIn profile URL, e.g. 'https://www.linkedin.com/in/jane-doe'.",
    ).optional(),
    linkedinId: z.string().min(1).describe(
        "LinkedIn member id or public identifier (the part after /in/).",
    ).optional(),
    email: z.email().describe("An email address of the person.").optional(),
    fullName: z.string().min(1).describe(
        "Full name. A name is only a clue together with `company`.",
    ).optional(),
    firstName: z.string().min(1).describe(
        "First name; used with `lastName` and `company`.",
    ).optional(),
    lastName: z.string().min(1).describe(
        "Last name; used with `firstName` and `company`.",
    ).optional(),
    company: zClueCompany.describe(
        "The person's employer, to go with a name: any one of its fields.",
    ).optional(),
};

export const zPersonClue = z.object(personClueShape).strict();

/** The cross-field rule and the ambiguity caveat, as `notes` entries —
 *  shared verbatim by the two clue-taking endpoints. */
export const PERSON_CLUE_NOTES: string[] = [
    "Give one of `personId`, `linkedinUrl`, `linkedinId` or `email`, or a " +
    "name (`fullName`, or `firstName` + `lastName`) together with a " +
    "`company`. Anything less answers 400 and is not charged.",
    "When several clues are given only the strongest is used: `personId`, " +
    "then `linkedinUrl`, `linkedinId`, `email`, then name + company. A " +
    "phone number is never a clue.",
    "A clue that matches several people answers the best match among " +
    "them. Prefer `personId` or `linkedinUrl` over a name.",
];
