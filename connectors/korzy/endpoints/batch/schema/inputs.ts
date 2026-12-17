import { z } from "zod";
import {
    zAddress,
    zAtSelection,
    zNearSelection,
    zParcelOptions,
    zPoint,
} from "../../../schema/common.ts";

export const zBatchItem = z.object({
    address: zAddress.optional(),
    point: zPoint.describe(
        "WGS 84 coordinates (`longitude`, `latitude`). Give exactly one of " +
            "`address`, `point`, or `korzy_id` per item.",
    ).optional(),
    korzy_id: z.string().min(1).max(200).describe(
        "A parcel's `korzy_id` (e.g. '37183-676db8ae68362b7a3685') or " +
            "'parcel:<korzy_id>' from a prior lookup. Queries that specific " +
            "parcel's boundary.",
    ).optional(),
}).strict();

/**
 * Request body for `POST /v1/batch` (mirror of Korzy `BatchInput`, D25:
 * optionality only, no `.default()`).
 */
export const zBatchBody = z.object({
    items: z.array(zBatchItem).min(1).max(25).describe(
        "1 to 25 locations to query with the same `at`, `near`, and `parcel` " +
            "options. Each item must provide exactly one of `address`, " +
            "`point`, or `korzy_id`.",
    ),
    at: zAtSelection.optional(),
    near: zNearSelection.optional(),
    parcel: zParcelOptions.describe(
        "Parcel field groups and optional includes (`shape`, `terrain`) " +
            "applied to every item. Only valid when `parcel` is included in " +
            "`at` (or `at` is `'*'` or omitted).",
    ).optional(),
}).strict();
