import { z } from "zod";

/** `resource` of an x402 requirement: a URL string or an object with `url`. */
const zResource = z.union([
    z.string().max(2000),
    z.object({ url: z.string().max(2000).optional() }).passthrough(),
]);

/** One entry of an x402 `accepts` array (v1 or v2 field names). */
const zRequirement = z.object({
    scheme: z.string().max(40).optional(),
    network: z.string().min(2).max(60).describe(
        "CAIP-2 network (eip155:8453) or v1 name (base).",
    ),
    payTo: z.string().min(10).max(120),
    asset: z.string().min(10).max(120),
    amount: z.union([z.string().max(40), z.number()]).describe(
        "x402 v2 amount in atomic units.",
    ).optional(),
    maxAmountRequired: z.union([z.string().max(40), z.number()]).describe(
        "x402 v1 amount in atomic units.",
    ).optional(),
    resource: zResource.optional(),
}).passthrough();

/**
 * POST /v1/payment-check body — mirrors https://tolca.tonbot.ca/openapi.json
 * and Tolca's own validator. Send ONE of `requirements`, `payment_required`
 * or `url` (Tolca answers 400 otherwise).
 */
export const zPaymentCheckBody = z.object({
    requirements: zRequirement.describe(
        "One entry of the x402 accepts array: network, payTo, asset, " +
            "amount or maxAmountRequired, resource.",
    ).optional(),
    payment_required: z.object({
        accepts: z.array(zRequirement).min(1).max(20),
        resource: zResource.optional(),
    }).passthrough().describe(
        "Or the full 402 response body with its accepts array.",
    ).optional(),
    url: z.string().max(2000).describe(
        "Or just the seller's paid URL: Tolca fetches its 402 payment " +
            "request itself (GET, then POST), without paying.",
    ).optional(),
    method: z.enum(["GET", "POST"]).describe(
        "Optional: method to use on the seller URL.",
    ).optional(),
    network: z.string().max(80).describe(
        "Optional: network to check when the seller offers several " +
            "(CAIP-2 like eip155:137, or base, polygon, solana); default Base.",
    ).optional(),
    seller_name: z.string().min(2).max(160).describe(
        "Optional: seller company name, screened against sanctions lists.",
    ).optional(),
    seller_country: z.string().length(2).describe(
        "Optional ISO-2 country code of the seller.",
    ).optional(),
    first_payment_check: z.boolean().describe(
        "Optional: flag a payTo wallet Tolca has never seen as an x402 seller.",
    ).optional(),
    live_seller_check: z.boolean().describe(
        "Optional: compare the invoice with the seller's own live 402 at the " +
            "resource URL.",
    ).optional(),
    exposure: z.boolean().describe(
        "Optional (Base only): where the funds received by the payTo wallet " +
            "come from.",
    ).optional(),
});
