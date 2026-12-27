import { z } from "zod";
import { zCourtId, zCursor, zLimit } from "../../../schema/case-law.ts";

/**
 * An ISO 8601 instant with or without a time zone: the pattern the hosted
 * connector's `z.iso.datetime({ offset: true, local: true })` compiles to,
 * so a day the calendar lacks, an hour past 23 or an offset past 23:59 is
 * refused before the wire. It is a plain pattern, without that schema's
 * `format: date-time`, because this framework enforces that format as RFC
 * 3339 and would refuse a stamp with no time zone, which Vaquill reads as
 * UTC.
 */
const SINCE =
    /^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z||([+-](?:[01]\d|2[0-3]):[0-5]\d)))$/;

/** Mirror of the case change feed query string (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    since: z.string().regex(SINCE).describe(
        "Only cases added or changed after this moment, ISO 8601, e.g. " +
            "'2026-12-01T00:00:00Z'. UTC when it has no time zone.",
    ),
    courtId: zCourtId.optional().describe(
        "Keep only this court, e.g. 'US_FED_CA9'.",
    ),
    cursor: zCursor,
    limit: zLimit,
}).strict();
