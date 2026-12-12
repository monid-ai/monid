import { z } from "zod";

/**
 * `POST /forms` — Rewuu's published request body
 * (https://rewuu.com/docs/api#forms, read 2026-12-12). A new form takes a
 * name and a purpose; every other field is optional. The ids that
 * `opening_question_language`, `tone`, `name_format` and the rule fields
 * take are the ones `GET /forms/options` lists for the business.
 */

/** The first question's language; follow-ups follow the customer's own. */
export const zOpeningQuestionLanguage = z.enum([
    "en",
    "es",
    "fr",
    "de",
    "it",
    "pt",
    "ko",
    "tr",
    "ja",
    "zh",
    "ar",
    "nl",
    "pl",
    "ru",
    "sv",
    "hi",
]);

/** The tone of the questions. */
export const zTone = z.enum(["warm", "neutral", "professional"]);

/** A full-name field, or separate first and last name fields. */
export const zNameFormat = z.enum(["full_name", "first_last"]);

/** Optional details offered at the end of the form. */
export const zCustomerDisclosure = z.strictObject({
    offer_name: z.boolean().optional().describe(
        "Offer a name field at the end.",
    ),
    name_format: zNameFormat.optional().describe(
        "Which name fields to offer when `offer_name` is true.",
    ),
    offer_email: z.boolean().optional().describe(
        "Offer an email field at the end.",
    ),
    offer_phone: z.boolean().optional().describe(
        "Offer a phone field at the end.",
    ),
    phone_country_code_required: z.boolean().optional().describe(
        "Require a country code when a phone number is shared.",
    ),
    custom_fields: z.array(
        z.strictObject({
            label: z.string().min(1).max(30).describe(
                "The field's label, up to 30 characters.",
            ),
        }),
    ).max(3).optional().describe("Up to 3 text fields of your own."),
});

/** When the form accepts responses. Omit for always available. */
export const zValidity = z.strictObject({
    mode: z.enum(["indefinite", "scheduled"]).optional().describe(
        "`indefinite` for always available, `scheduled` for dates.",
    ),
    valid_from: z.iso.datetime({ offset: true }).optional().describe(
        "When a scheduled form opens.",
    ),
    valid_until: z.iso.datetime({ offset: true }).optional().describe(
        "When a scheduled form closes; after `valid_from`.",
    ),
});

/** Which rule sets apply to the form. */
export const zFormRules = z.strictObject({
    set_ids: z.array(z.uuid()).optional().describe(
        "Rule sets to pick for this form.",
    ),
    excluded_set_ids: z.array(z.uuid()).optional().describe(
        "Sets marked for all forms to switch off for this form.",
    ),
});

/** The published `POST /forms` body. */
export const zCreateFormBody = z.strictObject({
    name: z.string().min(1).max(60).describe(
        "The form's name, 1 to 60 characters.",
    ),
    purpose: z.string().min(1).max(200).describe(
        "What you want to learn from customers, 1 to 200 characters.",
    ),
    opening_question_language: zOpeningQuestionLanguage.optional().describe(
        "The first question's language, from GET /forms/options.",
    ),
    tone: zTone.optional().describe(
        "The tone of the questions, from GET /forms/options.",
    ),
    customer_disclosure: zCustomerDisclosure.optional(),
    validity: zValidity.optional(),
    response_limit: z.number().int().positive().nullable().optional()
        .describe(
            "How many responses the form takes; null or absent for no " +
                "form limit (the plan allowance still applies).",
        ),
    rules: zFormRules.optional(),
});
