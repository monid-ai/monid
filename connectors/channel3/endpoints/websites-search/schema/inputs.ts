import { z } from "zod";
import {
    zCategoryScope,
    zVocabularyQuery,
    zVocabularySearchLimit,
} from "../../../schema/common.ts";

/** `GET /v1/websites/search` query parameters. The vendor's `country` is
 *  not mirrored: it only scopes the commission rate the provider strips. */
export const zWebsiteSearchQuery = z.object({
    query: zVocabularyQuery.describe(
        "Retailer name or domain, e.g. 'Nordstrom', 'nike.com'.",
    ),
    limit: zVocabularySearchLimit,
    category_ids: zCategoryScope,
}).strict();
