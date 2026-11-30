import { z } from "zod";
import {
    zCategoryScope,
    zVocabularyQuery,
    zVocabularySearchLimit,
} from "../../../schema/common.ts";

/** `GET /v1/brands/search` query parameters. The vendor's `country` is not
 *  mirrored: it only scopes the commission rate the provider strips. */
export const zBrandSearchQuery = z.object({
    query: zVocabularyQuery.describe(
        "Brand name or free text, e.g. 'Nike', 'lululemon'.",
    ),
    limit: zVocabularySearchLimit,
    category_ids: zCategoryScope,
}).strict();
