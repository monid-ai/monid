import { z } from "zod";

/** `GET /idealo/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zIdealoSearchQueryParams = z.object({
    query: z.string().min(1).max(200).describe(
        "One of query or category_id is required. Search text.",
    ).optional(),
    category_id: z.string().regex(new RegExp("^\\d{1,10}$")).describe(
        "One of query or category_id is required. idealo category id, digits only. Alone it browses the category; with query it narrows the search.",
    ).optional(),
    page: z.number().int().min(1).max(112).optional(),
    sort: z.enum([
        "RELEVANCE_DESC",
        "PRICE_ASC",
        "PRICE_DESC",
        "DISCOUNT_DESC",
        "CREATION_DATE_DESC",
    ]).optional(),
    "filters[]": z.array(z.string().regex(new RegExp("^\\d{1,12}$"))).max(20)
        .optional(),
    "item_states[]": z.array(
        z.enum([
            "BARGAIN",
            "SHORT_TERM_BARGAIN",
            "EXCLUDE_USED",
            "FAST_DELIVERABLE",
        ]),
    ).max(4).optional(),
    price_min: z.number().min(0).max(1000000).optional(),
    price_max: z.number().min(0).max(1000000).optional(),
}).strict();
