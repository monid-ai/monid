import { z } from "zod";

/** `GET /linkedin/jobs/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zLinkedinJobsSearchQueryParams = z.object({
    query: z.string().min(1).max(2048).describe("Required"),
    num: z.number().int().min(1).max(20).describe(
        "Results per page (1-20, default 10).",
    ).optional(),
    start: z.number().int().min(0).max(100).describe(
        "Starting index for pagination (0-100). Google serves at most about 100 results per query, so a larger start returns 422 at once and is never billed. Mutually exclusive with page.",
    ).optional(),
    page: z.number().int().min(1).max(10).describe(
        "Page number for pagination (1-10). Google serves at most about 100 results per query, so the offset (page - 1) × num must be 100 or less: with num=20 use page 1-6. A deeper page returns 422 at once and is never billed. Mutually exclusive with start.",
    ).optional(),
    hl: z.string().min(2).max(2).describe("Language").optional(),
    lr: z.string().regex(new RegExp("^lang_[a-z]{2}$")).describe(
        "Restrict results to a language (format: lang_xx).",
    ).optional(),
    gl: z.string().min(2).max(2).describe("Geolocation").optional(),
    cr: z.string().regex(new RegExp("^country[A-Z]{2}$")).describe(
        "Restrict results to a country (format: countryXX).",
    ).optional(),
    safe: z.enum(["active", "off"]).describe("Safety").optional(),
    dateRestrict: z.string().regex(new RegExp("^[dwmy]\\d*$")).describe(
        "Date filtering",
    ).optional(),
    sort: z.enum(["date", "date:r", "date:d"]).describe(
        "Sort by date (date, date:r, date:d).",
    ).optional(),
    filter: z.enum(["0", "1"]).describe(
        "Duplicate-content filter: 1 to omit near-duplicate results (default), 0 to keep them.",
    ).optional(),
    rights: z.enum([
        "cc_publicdomain",
        "cc_attribute",
        "cc_sharealike",
        "cc_noncommercial",
        "cc_nonderived",
    ]).describe(
        "Usage rights filter (cc_publicdomain, cc_attribute, cc_sharealike, cc_noncommercial, cc_nonderived).",
    ).optional(),
}).strict();
