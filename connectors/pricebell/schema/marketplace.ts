import { z } from "zod";

/**
 * The 33 Google Shopping countries PriceBell reads, from the vendor OpenAPI
 * (https://www.pricebell.dev/openapi.json). Shared by search and history.
 */
export const zPricebellMarketplace = z.enum([
    "us",
    "gb",
    "fr",
    "de",
    "es",
    "it",
    "nl",
    "be",
    "at",
    "ch",
    "ie",
    "pt",
    "pl",
    "se",
    "dk",
    "no",
    "fi",
    "cz",
    "hu",
    "ro",
    "gr",
    "ca",
    "mx",
    "br",
    "ar",
    "cl",
    "co",
    "au",
    "nz",
    "in",
    "sg",
    "ae",
    "za",
])
    .describe(
        "Country whose Google Shopping is read, prices in its currency " +
            "(us = USD, gb = GBP, fr/de/es/it... = EUR). Default `us`.",
    );
