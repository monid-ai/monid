import { z } from "zod";

/**
 * Request fragments the case-law endpoints share. Values, patterns and
 * bounds are those of the OpenAPI (https://api.vaquill.ai/external/openapi.json,
 * read 2026-12-13); Vaquill answers anything outside them with a 422, which
 * bills nothing.
 */

/** A record id: its prefix and 20 uppercase hex characters. */
const recordId = (prefix: string) =>
    z.string().regex(new RegExp(`^${prefix}_[0-9A-F]{20}$`));

export const zCaseId = recordId("USCASE").describe(
    "Case id, e.g. 'USCASE_0317200C1D24FE400868'. Take it from a search, " +
        "resolve or list result.",
);

export const zOpinionId = recordId("USOP").describe(
    "Opinion id, e.g. 'USOP_A01A5050660B5D6F195A'. Take it from a case's " +
        "opinions list or its leadOpinionId.",
);

export const zJudgeId = recordId("USJDG").describe(
    "Judge id, e.g. 'USJDG_3BAB374AFEC35377BAA5'. Take it from a judge " +
        "search or from a case's metadata.judgeIds.",
);

export const zDocketId = recordId("USDKT").describe(
    "Docket id, e.g. 'USDKT_A88870EFFDBBD5C3E802'. Take it from a docket " +
        "search or an oral argument.",
);

export const zOralArgumentId = recordId("USARG").describe(
    "Oral argument id, e.g. 'USARG_5AFE93558DBD3D47A512'. Take it from the " +
        "oral arguments list or a docket.",
);

export const zCourtId = z.string().regex(/^US_[A-Z0-9_]{2,40}$/).describe(
    "Court id, e.g. 'US_FED_SCOTUS' or 'US_FED_CA9'. The courts " +
        "endpoint (free) lists them.",
);

export const zCourtLevel = z.enum([
    "supreme",
    "appellate",
    "trial",
    "bankruptcy",
    "bankruptcy_appellate",
    "special",
    "attorney_general",
    "agency",
    "other",
]);

export const zCourtSystem = z.enum([
    "federal",
    "state",
    "territorial",
    "tribal",
    "military",
]);

export const zPublicationStatuses = z.array(z.enum([
    "published",
    "unpublished",
    "unknown",
    "errata",
    "separate",
    "in_chambers",
    "relating_to",
])).min(1).max(7).describe(
    "Keep only decisions with one of these publication statuses, e.g. " +
        "['published'].",
);

export const zCourtIds = z.array(zCourtId).min(1).max(50);

export const zLimit = z.number().int().min(1).max(100).optional().describe(
    "Rows per page (1-100, default 20).",
);

export const zOffset = z.number().int().min(0).max(10000).optional().describe(
    "Rows to skip (0-10000). Page on while hasMore is true.",
);

export const zCursor = z.string().min(1).max(300).optional().describe(
    "nextCursor of the previous page. Keep the other filters the same.",
);

/** Filters and paging of the two `/citations` endpoints. */
export const zCitationsQueryParams = z.object({
    direction: z.enum(["cited_by", "cites"]).optional().describe(
        "'cited_by' (default): who cites it. 'cites': what it cites.",
    ),
    category: z.enum(["negative", "caution", "neutral"]).optional().describe(
        "Keep only citations of this kind.",
    ),
    treatment: z.enum([
        "overruled",
        "abrogated",
        "reversed",
        "vacated",
        "superseded",
        "disapproved",
        "distinguished",
        "criticized",
        "questioned",
        "limited",
        "declined_to_follow",
        "followed",
        "cited",
        "explained",
        "relied_on",
    ]).optional().describe(
        "Keep only citations with this treatment, e.g. 'overruled'.",
    ),
    limit: zLimit,
    offset: zOffset,
}).strict();

/** `include` of the two court endpoints. */
export const zCourtInclude = z.enum(["coverage", "coverage.years"]).optional()
    .describe(
        "'coverage' adds what is held for the court: decision count, first " +
            "and last year, newest decision. 'coverage.years' adds the count " +
            "per year.",
    );

/** `format` of the two opinion-text endpoints. */
export const zOpinionFormat = z.enum(["html", "text"]).optional().describe(
    "'text' is plain text, the better choice for a model. 'html' (default) " +
        "is marked up, with links to the cited cases.",
);

/** A real calendar date, so `2026-02-30` fails here rather than at the
 *  vendor. Compiles to a `date` format the engine enforces. */
export const zDate = z.iso.date();
