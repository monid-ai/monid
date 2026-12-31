import { z } from "zod";
import {
    zDates,
    zNames,
    zOneOf,
    zPaging,
    zPeriod,
    zText,
} from "../../../schema/common.ts";

/** POST /leadership_changes/search body (https://fsome.com/api-docs, 2026-12-31). */
export const zBody = z.object({
    filters: z.object({
        changes: zOneOf("joined, left or both (default: both).", [
            "joined",
            "left",
        ]),
        role_types: zOneOf("Kind of role, any of them (default: both).", [
            "executive",
            "board_member",
        ]),
        title: zText('Title contains (e.g. "chief revenue").'),
        person_name: zText("Person's name (starts with)."),
        company_name: zText("Company name (starts with)."),
        company_id: z.number().int().min(1).describe(
            "Changes at this company (FSOME company id).",
        ).optional(),
        company_countries: zNames("Countries of the company."),
        changed: zDates("Joined or left between these dates."),
        changed_within: zPeriod("Joined or left within this period."),
    }).strict().optional(),
    ...zPaging,
}).strict();
