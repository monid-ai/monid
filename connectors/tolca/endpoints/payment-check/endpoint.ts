import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zPaymentCheckBody } from "./schema/inputs.ts";

/** POST /v1/payment-check — check one x402 payment request, flat per call. */
export default defineEndpoint({
    meta: {
        displayName: "x402 Payment Check",
        summary: "Is this x402 seller safe to pay? Check before signing.",
        description: "Check an x402 payment request before an agent signs " +
            "it. Send the seller's paid URL, its full 402 body, or one " +
            "accepts entry. Tolca checks the payTo wallet against OFAC SDN " +
            "crypto addresses, Circle's USDC freeze list and a scam " +
            "address list, the seller domain against a crypto phishing " +
            "list, that the asset is official USDC on its network (13 " +
            "networks incl. Base, Solana, Polygon, Arbitrum), and the price " +
            "and payTo against the seller's public x402 listing and the " +
            "wallets on record for that resource. Returns allow / review / " +
            "block with reasons, a risk score, an invoice hash with a " +
            "validity deadline (pay only the invoice whose hash matches) " +
            "and an Ed25519-signed receipt.",
        docsUrl: "https://tolca.tonbot.ca/v1/payment-check",
        categories: ["compliance-screening", "onchain-data"],
    },
    endpoint: "/v1/payment-check",
    request: { method: "POST", path: "/partner/v1/payment-check" },
    input: {
        schema: {
            // Tolca answers 400 unless exactly one of `requirements`,
            // `payment_required` or `url` is sent: one strict arm per
            // selector, each omitting the other two.
            body: z.union([
                zPaymentCheckBody.required({ requirements: true }).omit({
                    payment_required: true,
                    url: true,
                }).strict(),
                zPaymentCheckBody.required({ payment_required: true }).omit({
                    requirements: true,
                    url: true,
                }).strict(),
                zPaymentCheckBody.required({ url: true }).omit({
                    requirements: true,
                    payment_required: true,
                }).strict(),
            ]).describe(
                "Provide exactly one of `requirements`, `payment_required` " +
                    "or `url`.",
            ),
        },
    },
    usage: {
        /** $0.01 per call — Tolca's published list price. */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "check",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
