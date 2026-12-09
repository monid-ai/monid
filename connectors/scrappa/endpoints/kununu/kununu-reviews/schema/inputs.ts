import { z } from "zod";

/** `GET /kununu/reviews` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zKununuReviewsQueryParams = z.object({
    country: z.enum(["de", "at", "ch"]).describe(
        'Country code of the company (e.g., "de", "at", "ch")',
    ),
    company_slug: z.string().min(1).max(255).describe(
        'Company slug from Kununu (e.g., "bmwgroup", "sap")',
    ),
    company_id: z.guid().describe(
        "Company UUID. Optional; resolved from company_slug when omitted.",
    ).optional(),
    page: z.number().int().min(1).describe(
        "Page number (default: 1). Kununu currently restricts anonymous access to review pages after page 1: those pages return HTTP 503 with error_code upstream_review_fenced, meta.complete=false and retryable=false, without data, without Retry-After and without billing. Repeating the same request cannot unlock them.",
    ).optional(),
    review_type: z.enum(["employees", "candidates"]).describe(
        'Type of reviews: "employees" or "candidates" (default: "employees")',
    ).optional(),
    sort: z.enum(["worst", "best", "newest", "oldest"]).describe(
        'Sort order. "newest" and "oldest" order the full result set by last review activity, which is the creation date unless the review was edited later. "best" and "worst" order each returned page by score while preserving stable, non-overlapping pagination. Omit to use the default kununu relevance ordering. For incremental syncing, compare the updatedAt field rather than createdAt.',
    ).optional(),
    recovery: z.enum(["partial"]).describe(
        'Set to "partial" on fenced page 2 for bounded server-selected filter fanout. Incomplete results return HTTP 503 with data and meta.partial=true; do not paginate them.',
    ).optional(),
    "score_filters[]": z.array(
        z.enum(["excellent", "good", "satisfactory", "subpar"]),
    ).describe(
        'Filter by ratings: ["excellent", "good", "satisfactory", "subpar"]',
    ).optional(),
    "recommended_filters[]": z.array(z.enum(["yes", "no"])).describe(
        'Filter by recommendation status: ["yes", "no"]',
    ).optional(),
    "jobstatus_filters[]": z.array(z.enum(["current", "former"])).describe(
        'Filter by employment status: ["current", "former"]',
    ).optional(),
    "position_filters[]": z.array(
        z.enum([
            "employee",
            "manager",
            "apprentice",
            "student",
            "intern",
            "freelancer",
            "contractor",
        ]),
    ).describe(
        'Filter by position: ["employee", "manager", "apprentice", "student", "intern", "freelancer", "contractor"]',
    ).optional(),
    "department_filters[]": z.array(
        z.enum([
            "administration",
            "sales",
            "legal",
            "operations",
            "recruiting",
            "communication",
            "product",
            "logistic",
            "it",
            "management",
            "research",
            "controlling",
            "design",
            "procurement",
        ]),
    ).describe(
        'Filter by department: ["administration", "sales", "legal", "operations", "recruiting", "communication", "product", "logistic", "it", "management", "research", "controlling", "design", "procurement"]',
    ).optional(),
    "response_filters[]": z.array(z.enum(["yes", "no"])).describe(
        'Filter by company response: ["yes", "no"]',
    ).optional(),
    "result_filters[]": z.array(
        z.enum(["hired", "rejected", "offerDeclined", "deferred"]),
    ).describe(
        'Filter candidate reviews by application outcome: ["hired", "rejected", "offerDeclined", "deferred"]',
    ).optional(),
    "date_filters[]": z.array(
        z.enum(["24months", "12months", "6months", "30days"]),
    ).describe(
        'Filter by date range: ["24months", "12months", "6months", "30days"]',
    ).optional(),
    fetch_factor_scores: z.boolean().describe(
        'Include detailed factor ratings in response (adds ratings array with items like {"id": "workLifeBalance", "score": 4.5, "roundedScore": 5.0, "text": "Work-life balance"})',
    ).optional(),
}).strict();
