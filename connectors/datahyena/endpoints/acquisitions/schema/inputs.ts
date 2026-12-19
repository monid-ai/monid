import { z } from "zod";
import {
    zCountries,
    zDomain,
    zEventWindow,
    zIndustryGroups,
    zListPaging,
    zNaics,
    zUsd,
    zVerticals,
} from "../../../schema/common.ts";

/** GET /acquisitions query params. */
export const zAcquisitionsQueryParams = z.object({
    paymentType: z.array(z.enum(["cash", "stock", "mixed", "undisclosed"]))
        .optional().describe("Payment types (OR)."),
    status: z.array(z.enum(["announced", "completed", "terminated"]))
        .optional().describe(
            "Deal status (OR); terminated means called off or blocked.",
        ),
    isMerger: z.boolean().optional().describe(
        "true for mergers, false for acquisitions.",
    ),
    minAmountUsd: zUsd.optional(),
    maxAmountUsd: zUsd.optional(),
    countries: zCountries.optional(),
    industryGroups: zIndustryGroups.optional(),
    verticals: zVerticals.optional(),
    naicsCode: zNaics.optional(),
    domain: zDomain.optional(),
    companyId: z.string().min(1).optional().describe(
        "Datahyena company id, as acquirer or target.",
    ),
    ...zListPaging,
    ...zEventWindow,
}).strict();
