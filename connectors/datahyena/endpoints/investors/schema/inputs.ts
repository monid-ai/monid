import { z } from "zod";
import {
    zCountries,
    zCountryCodes,
    zDate,
    zDomain,
    zListPaging,
    zUpdatedSince,
    zUsd,
} from "../../../schema/common.ts";

/** GET /investors query params. */
export const zInvestorsQueryParams = z.object({
    search: z.string().min(1).optional().describe(
        "Keyword over investor name and domain.",
    ),
    type: z.array(z.enum([
        "vc",
        "angel",
        "cvc",
        "pe",
        "growth",
        "accelerator",
        "family_office",
        "syndicate",
        "unknown",
    ])).optional().describe("Investor types (OR)."),
    countries: zCountries.optional(),
    investsIn: zCountryCodes.optional().describe(
        "Countries of the companies they funded (OR).",
    ),
    domain: zDomain.optional().describe("Exact investor domain."),
    minRoundUsd: zUsd.optional().describe(
        "Joined at least one round of this size (whole USD).",
    ),
    minRounds: z.number().min(1).optional(),
    activeSince: zDate.optional().describe(
        "Latest round on or after this date.",
    ),
    hasFirmographics: z.boolean().optional(),
    ...zListPaging,
    since: zUpdatedSince,
}).strict();
