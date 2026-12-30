import { z } from "zod";
import { orderBy, whereTree, zAfter, zSize } from "../../../schema/common.ts";

/** POST /v1/researchers/query body. Strict, as the vendor declares it. */
export const zMetixResearchersQueryBody = z.object({
    where: whereTree(
        "has_affiliation requires every condition inside it to match the " +
            "same institution the person signed papers at. has_paper takes " +
            "paper fields (the ones metix#v1/papers/query filters on) and " +
            "matches a researcher when at least one of their papers meets " +
            "every condition inside it.",
        "researchers",
    ),
    size: zSize,
    after: zAfter,
    order_by: orderBy(
        "relevance, h_index, citations, paper_count, last_paper_year, " +
            "h_index_recent or citations_recent",
    ),
    paper_match: z.string().nullable().describe(
        "With has_paper only. all (the default) uses every matching paper " +
            "and is refused when they are by more than 65,536 researchers. " +
            "top uses the 5,000 papers that match best, or the most cited " +
            "ones when the paper conditions have no text. That is a sample, " +
            "so `total` can differ slightly between calls.",
    ).optional(),
}).strict();
