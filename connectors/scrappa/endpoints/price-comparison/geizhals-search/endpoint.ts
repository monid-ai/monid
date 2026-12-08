import { defineEndpoint } from "@shared/core";
import { zGeizhalsSearchQueryParams } from "./schema/inputs.ts";

/** GET /geizhals/search — Geizhals Product Search. */
export default defineEndpoint({
    meta: {
        displayName: "Geizhals Product Search",
        summary:
            "Search the Geizhals price-comparison site (DE, AT, EU, PL, UK) for products with best prices and ratings.",
        description:
            "Search Geizhals, the leading price comparison for electronics in the German-speaking market, and get the products as JSON: product id (gzhid), name, manufacturer, category, images, best price per offer with shop and link, rating and review count, test-report metascore and GTIN, plus facets (manufacturers, categories, price range) and pagination. Choose the market (de, at, eu, pl, uk) and language, sort, filter by category and manufacturer and set the page size. Suited to price monitoring and product research. Open one product with scrappa#geizhals/product.",
        docsUrl: "https://scrappa.co/docs/geizhals-api/geizhals_search",
        categories: ["product-search"],
        notes: [
            "`loc` is the market (`de`, `at`, `eu`, `pl`, `uk`); `lang` is `de` or `en`.",
            "A search with no matches answers 200 with `products: []` and is charged one credit.",
        ],
    },
    request: { method: "GET", path: "/geizhals/search" },
    input: {
        schema: {
            queryParams: zGeizhalsSearchQueryParams,
        },
    },
});
