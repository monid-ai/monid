import { z } from "zod";

export const zResponseLength = z.union([
    z.enum(["short", "medium", "large", "max"]),
    z.number().int().positive(),
]).describe(
    "Content character cap: short 25000, medium 50000, large 100000, max unlimited, or a positive integer.",
);

export const zSearchDate = z.union([
    z.string().regex(/^\d{4}$/),
    z.iso.date(),
    z.iso.datetime({ offset: true }),
]).describe(
    "YYYY, YYYY-MM-DD, or ISO-8601 datetime; sub-day timestamps require historical_cache: true.",
);

export const zCountryCode = z.enum([
    "ALL",
    "AR",
    "AU",
    "AT",
    "BE",
    "BR",
    "CA",
    "CL",
    "DK",
    "FI",
    "FR",
    "DE",
    "HK",
    "IN",
    "ID",
    "IT",
    "JP",
    "KR",
    "MY",
    "MX",
    "NL",
    "NZ",
    "NO",
    "CN",
    "PL",
    "PT",
    "PH",
    "RU",
    "SA",
    "ZA",
    "ES",
    "SE",
    "CH",
    "TW",
    "TR",
    "GB",
    "US",
]).describe("ISO 3166-1 alpha-2 country code for geo-targeted web search.");

export const zSourceBiases = z.record(
    z.string(),
    z.number().int().min(-5).max(5),
).describe(
    "Soft source ranking biases: domain or URL path keys mapped to integers from -5 to +5.",
);

// An explicit pattern survives Zod's JSON Schema conversion; the protocol
// option alone does not enforce HTTP/HTTPS in the compiled artifact.
export const zHttpUrl = z.intersection(
    z.url(),
    z.string().regex(/^https?:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/),
);

export const zTaskIdPathParams = z.strictObject({
    id: z.string().min(1).describe("DeepResearch task ID."),
});
