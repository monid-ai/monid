import { z } from "zod";
import { orderBy, whereTree, zAfter, zSize } from "../../../schema/common.ts";

/** POST /v1/papers/query body. Strict, as the vendor declares it. */
export const zMetixPapersQueryBody = z.object({
    where: whereTree(
        "has_author requires every condition inside it to match the same " +
            "author: someone named X who signed institution Y, rather than " +
            "an author named X and another at Y.",
        "papers",
    ),
    size: zSize,
    after: zAfter,
    order_by: orderBy("relevance, citations, year or published_date"),
}).strict();
