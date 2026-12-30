import { z } from "zod";
import { zNames, zPaging, zPeriod } from "../../../schema/common.ts";

/** POST /leadership_changes/search body (https://fsome.com/api-docs, 2026-12-30). */
export const zBody = z.object({
    filters: z.object({
        changes: z.array(z.enum(["joined", "left"])).describe(
            "Kind of change.",
        ).optional(),
        title: z.string().min(2).max(200).describe(
            "Job title, matched as contains.",
        ).optional(),
        company_countries: zNames("Countries of the company."),
        changed_within: zPeriod("Changed within this period."),
    }).strict(),
    ...zPaging,
}).strict();
