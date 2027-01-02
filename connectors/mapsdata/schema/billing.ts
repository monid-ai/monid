import { z } from "zod";

export const zBillingModel = z.enum(["credits", "usage"]).describe(
    "Monid billing selector. Match billing_model from the free Mapsdata account lookup. Defaults to credits.",
);

export const zEnrichmentOptions = z.object({
    business_emails: z.boolean().optional(),
    owner_emails: z.boolean().optional(),
    owner_phones: z.boolean().optional(),
}).strict();

export const usageBalance = {
    label: "Mapsdata Usage-Based US dollars",
    description: "One unit is one US dollar of prepaid Mapsdata balance.",
};
