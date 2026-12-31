import { z } from "zod";

/** The segment filter shared by `#companies/count` and `#companies/search` —
 *  vendor mirror (optionality only, D25). */
export const zFilterShape = {
    activityCode: z.string().regex(/^\d{7}$/).describe(
        "CNAE activity code, 7 digits without punctuation, e.g. 8630504 " +
            "(dental clinics). Find it with prospek#activity-codes.",
    ),
    state: z.string().regex(/^[A-Za-z]{2}$/).describe(
        "Brazilian state (UF), two letters, e.g. SP.",
    ),
    city: z.string().min(2).max(80).describe(
        "Municipality name inside `state`, accents and case ignored, e.g. " +
            "Campinas. Omit for the whole state.",
    ).optional(),
    openedWithinDays: z.number().int().min(1).max(3650).describe(
        "Only companies opened in the last N days.",
    ).optional(),
    size: z.enum(["01", "03", "05"]).describe(
        "Receita size code: 01 micro, 03 small, 05 other (larger).",
    ).optional(),
};
