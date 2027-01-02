import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/facebook/search_ads` query parameters. */
export const zFacebookSearchAdsQueryParams = z.object({
    query: z.string().max(200).describe(
        "Keywords matched against the ad's text, in any order. Wrap the " +
            'query in double quotes ("cold brew") to match an exact phrase.',
    ),
    country: z.string().describe(
        "Region: an ISO 3166-1 alpha-2 country code such as US or BR " +
            "(case-insensitive). Only ads delivered in this country.",
    ).optional(),
    lang: z.string().describe(
        "Preferred language: a BCP-47 tag such as en or pt-BR " +
            "(case-insensitive; _ is read as -). Only ads whose text Meta " +
            "detects as this language, by its primary subtag (pt-BR matches " +
            "pt).",
    ).optional(),
    status: z.enum(["active", "inactive", "all"]).describe(
        "Only active items, only inactive ones, or both (all). active: ads " +
            "still running. inactive: ads that stopped. Default: all.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. Keeps ads that ran during the " +
            "window: first ran before until, and still active or last ran at " +
            "or after since. Run dates are whole days in US Pacific time.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(10),
    ...zCommonShape,
}).strict();
