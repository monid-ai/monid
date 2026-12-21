import { z } from "zod";
import { zCompanyDomain } from "../../../schema/common.ts";

/** The name arm of `POST /v2/enrich/persons`: first and last names with
 *  the company, by domain or by name. A name alone rarely resolves, so the
 *  company is required here. */
const zNameFields = z.object({
    firstName: z.string().min(1).describe("First name, e.g. 'Jane'."),
    lastName: z.string().min(1).describe("Last name, e.g. 'Doe'."),
    companyDomain: zCompanyDomain.optional(),
    companyName: z.string().min(1).describe(
        "Company name, when the domain is unknown, e.g. 'Acme'.",
    ).optional(),
}).strict();

export const zEnrichPersonNameBody = z.union([
    zNameFields.required({ companyDomain: true }),
    zNameFields.required({ companyName: true }),
]).describe(
    "Provide `firstName` and `lastName` with `companyDomain` (preferred) " +
        "or `companyName`.",
);
