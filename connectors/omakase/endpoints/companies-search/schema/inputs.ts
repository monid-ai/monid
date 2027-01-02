import { z } from "zod";
import { zLimit } from "../../../schema/common.ts";

/** GET /companies/search query — the vendor mirror. At least one of q,
 *  prefecture, industry: bound as a union in endpoint.ts. */
export const zCompaniesSearchQueryParams = z.object({
    // the vendor's pattern: not blank, no control characters
    q: z.string().min(1).max(120)
        // deno-lint-ignore no-control-regex
        .regex(/^(?=[\s\S]*\S)[^\u0000-\u001f\u007f]+$/).describe(
            "The whole company name, up to 120 characters. Part of a name " +
                "finds nothing. The legal form (株式会社) can be left out.",
        ).optional(),
    prefecture: z.string().regex(/^(0[1-9]|[1-3][0-9]|4[0-7])$/).describe(
        "Prefecture as a two-digit JIS code, '01' (Hokkaido) to '47' " +
            "(Okinawa); '13' is Tokyo.",
    ).optional(),
    industry: z.string().regex(/^[A-T]$/).describe(
        "Japan Standard Industrial Classification major code, one capital " +
            "letter 'A' to 'T'; 'E' is manufacturing.",
    ).optional(),
    limit: zLimit.describe("Max companies to return, 1 to 25. Default 25.")
        .optional(),
    cursor: z.string().regex(/^[A-Za-z0-9_-]{64}$/).describe(
        "next_cursor from the previous page. Always send it with the same " +
            "q, prefecture, and industry as the first request.",
    ).optional(),
}).strict();
