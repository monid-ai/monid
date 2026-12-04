import { z } from "zod";

/** Mirrors `GET /v1/linkedin/companies/{company}` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsLinkedinLinkedinCompanyPathParams = z.object({
    company: z.string().min(2).max(300).describe(
        "The page\u2019s universal name (the part after /company/ or /showcase/) or its URL.",
    ),
}).strict();

export const zGsLinkedinLinkedinCompanyQueryParams = z.object({
    page_type: z.enum(["company", "showcase"]).describe(
        "showcase for a /showcase/ page given by name; a URL says it itself.",
    ).optional(),
}).strict();
