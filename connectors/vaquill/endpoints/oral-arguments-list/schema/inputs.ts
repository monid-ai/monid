import { z } from "zod";
import {
    zCourtId,
    zDate,
    zDocketId,
    zLimit,
    zOffset,
} from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    courtId: zCourtId.optional().describe("One court."),
    docketId: zDocketId.optional().describe("One docket."),
    dateFrom: zDate.optional().describe("Earliest date, YYYY-MM-DD."),
    dateTo: zDate.optional().describe("Latest date, YYYY-MM-DD."),
    limit: zLimit.optional().describe("Rows per page, up to 100."),
    offset: zOffset.optional().describe("Rows to skip, up to 10000."),
});
