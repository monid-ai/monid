import { z } from "zod";
import {
    COUNTRY_CODES,
    INDUSTRY_GROUPS,
    NAICS_CODES,
    VERTICALS,
} from "./values.ts";

export const zDate = z.string().min(1).describe(
    "YYYY-MM-DD; an ISO-8601 timestamp is also accepted.",
);

export const zCountries = z.array(z.enum([...COUNTRY_CODES, "unknown"]))
    .describe(
        "ISO-3166 alpha-2 HQ country codes (OR); `unknown` matches companies " +
            "with no country on file.",
    );

export const zCountryCodes = z.array(z.enum(COUNTRY_CODES));

export const zIndustryGroups = z.array(z.enum(INDUSTRY_GROUPS)).describe(
    "LinkedIn industry labels (OR), e.g. 'Software Development'.",
);

export const zVerticals = z.array(z.enum(VERTICALS)).describe(
    "Sector buckets (OR).",
);

export const zNaics = z.enum(NAICS_CODES).describe(
    "NAICS 2022 code; matches the code and everything beneath it.",
);

export const zDomain = z.string().min(1).describe(
    "Company domain; matches its primary domain or any domain it redirected " +
        "from. A full URL is reduced to its domain.",
);

export const zUsd = z.number().min(0).describe("Whole USD.");

export const zListPaging = {
    limit: z.number().min(1).max(100).optional().describe(
        "Rows to return, 1 to 100; 20 when omitted. Billing is 1 credit per " +
            "row returned.",
    ),
    cursor: z.string().min(1).optional().describe(
        "pagination.nextCursor from the previous page.",
    ),
    includeTotal: z.boolean().optional().describe(
        "Also return pagination.total. Costs no credits.",
    ),
};

export const zEventWindow = {
    since: zDate.optional().describe(
        "Announced on or after this date (YYYY-MM-DD).",
    ),
    until: zDate.optional().describe(
        "Announced on or before this date (YYYY-MM-DD, inclusive).",
    ),
};

export const zUpdatedSince = zDate.optional().describe(
    "Created or updated on or after this date (YYYY-MM-DD).",
);
