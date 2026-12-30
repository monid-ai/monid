import { z } from "zod";
import {
    zAddress,
    zAtSelection,
    zNearSelection,
    zParcelOptions,
    zPoint,
} from "../../../schema/common.ts";

/**
 * Request body for `POST /v1/lookup` (mirror of Korzy `LookupInput`, D25:
 * optionality only, no `.default()`). Provide exactly one of `point` or
 * `address`.
 */
export const zLookupBody = z.object({
    point: zPoint.describe(
        "Coordinates to query (`longitude` and `latitude`). Provide " +
            "exactly one of `point` or `address`.",
    ).optional(),
    address: zAddress.optional(),
    at: zAtSelection.optional(),
    near: zNearSelection.optional(),
    parcel: zParcelOptions.describe(
        "Parcel field groups and optional includes (`shape`, `terrain`). " +
            "Only valid when `parcel` is included in `at` (or `at` is `'*'` " +
            "or omitted).",
    ).optional(),
}).strict();
