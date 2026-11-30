import { z } from "zod";
import {
    zVocabularyQuery,
    zVocabularySearchLimit,
} from "../../../schema/common.ts";

/** `GET /v1/categories/search` query parameters. */
export const zCategorySearchQuery = z.object({
    query: zVocabularyQuery.describe(
        "Product type or free text, e.g. 'sofas', 'yoga mats'.",
    ),
    limit: zVocabularySearchLimit,
}).strict();
