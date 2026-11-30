import { z } from "zod";
import {
    zCountryCode,
    zCurrencyCode,
    zFilterList,
    zLanguageCode,
    zLengthUnit,
    zPathId,
    zWeightUnit,
} from "../../../schema/common.ts";

/** `GET /v1/products/{product_id}` path and query parameters. */
export const zProductDetailPathParams = z.object({
    product_id: zPathId.describe(
        "Channel3 product id (`products[].id` from a search, `product.id` " +
            "from a lookup). Opaque: not constructed by the caller.",
    ),
}).strict();

export const zProductDetailQueryParams = z.object({
    website_ids: zFilterList.nullable().describe(
        "Constrain the buy URL to these retailers (website ids or domains " +
            'such as "nike.com") when several sell the product. Travels as ' +
            "repeated `website_ids` keys.",
    ).optional(),
    language: zLanguageCode.nullable().describe(
        "ISO 639-1 language. Matches any language when unset; en only when " +
            "country and currency are also unset.",
    ).optional(),
    country: zCountryCode.nullable().describe(
        "ISO 3166-1 alpha-2 country, plus EU. Inferred from language when " +
            "country and currency are both unset, defaulting to US.",
    ).optional(),
    currency: zCurrencyCode.nullable().describe(
        "ISO 4217 currency. Inferred from country when unset; USD only when " +
            "all three locale fields are unset.",
    ).optional(),
    length_unit: zLengthUnit.nullable().describe(
        "Unit for length dimensions; the merchant's own when unset.",
    ).optional(),
    weight_unit: zWeightUnit.nullable().describe(
        "Unit for weight; the merchant's own when unset.",
    ).optional(),
}).strict();
