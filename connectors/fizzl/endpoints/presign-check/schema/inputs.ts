import { z } from "zod";

/**
 * presign-guard POST /v1/check body — a field-for-field mirror of the
 * published request schema (https://presign-guard.fizzl.eu/openapi.json,
 * checked 2026-12-16), enums and length caps included.
 *
 * The vendor schema also carries per-`type` requirements (an `allOf` of
 * if/then rules: approval, transaction and signature need `chainId`;
 * authorization needs `chainId` + `address`; solana and stellar need
 * `transaction`; xrpl needs `tx`; message needs `message`; algorand needs
 * `transaction` or `transactions`; near needs one of `transaction`, `tx`,
 * `transactions`, `nep413`). Those stay with the vendor — it answers 400
 * naming the missing field, which settles as provider-error data at zero
 * usage — and are spelled out in the endpoint's `meta.notes`.
 */
const TYPES = [
    "approval",
    "transaction",
    "signature",
    "authorization",
    "message",
    "solana",
    "xrpl",
    "algorand",
    "stellar",
    "near",
] as const;

/** The EVM chains presign-guard reads (Ethereum, OP, BNB, Polygon, Monad,
 *  X Layer, Base, Arbitrum, Robinhood Chain, Avalanche). */
const CHAIN_IDS = [1, 10, 56, 137, 143, 196, 8453, 42161, 4663, 43114] as const;

const zObject = z.record(z.string(), z.unknown());

export const zPresignCheckBody = z.object({
    type: z.enum(TYPES).describe(
        "What the agent is about to sign: approval (ERC-20 allowance), " +
            "transaction (EVM call), signature (EIP-712 typed data, e.g. a " +
            "Permit or an x402 EIP-3009 payment), authorization (EIP-7702), " +
            "message (personal_sign / eth_sign), or a solana, xrpl, " +
            "algorand, stellar or near transaction.",
    ),
    chainId: z.union(CHAIN_IDS.map((id) => z.literal(id))).optional()
        .describe(
            "EVM chain id; required for approval, transaction, signature " +
                "and authorization. One of 1, 10, 56, 137, 143, 196, 8453, " +
                "42161, 4663, 43114. Example: 8453 (Base).",
        ),
    token: z.string().optional().describe("approval: the token contract."),
    spender: z.string().optional().describe(
        "approval: who gets the allowance.",
    ),
    amount: z.string().optional().describe(
        "approval: amount in base units (0 = revoke).",
    ),
    to: z.string().optional().describe("transaction: target contract."),
    data: z.string().optional().describe(
        "transaction: 0x-prefixed calldata.",
    ),
    value: z.string().optional().describe(
        "transaction: native value in wei.",
    ),
    from: z.string().optional().describe(
        "transaction, optional: the wallet that would send it; with it the " +
            "transaction is simulated and the balance changes are returned.",
    ),
    typedData: z.union([zObject, z.string()]).optional().describe(
        "signature: the eth_signTypedData_v4 payload (Permit, Permit2, " +
            "EIP-3009 x402 payment, Seaport).",
    ),
    address: z.string().optional().describe(
        "authorization: the contract the EIP-7702 authorization delegates " +
            "the wallet to (0x0…0 clears a delegation).",
    ),
    authorizationChainId: z.number().int().optional().describe(
        "authorization, optional: the chain id inside the authorization; " +
            "defaults to chainId, 0 = valid on every chain.",
    ),
    nonce: z.string().optional().describe(
        "authorization, optional: the authorization nonce.",
    ),
    method: z.enum(["personal_sign", "eth_sign"]).optional().describe(
        "message: how it is signed (default personal_sign); eth_sign is " +
            "always red.",
    ),
    message: z.string().max(16384).optional().describe(
        "message: the text or 0x-hex about to be signed.",
    ),
    transaction: z.string().max(12000).optional().describe(
        "solana: the serialized transaction (base64); stellar: a base64 XDR " +
            "envelope; algorand or near: one transaction (base64).",
    ),
    transactions: z.array(z.union([z.string(), zObject])).max(16).optional()
        .describe(
            "algorand: the atomic group, each base64 msgpack; near: several " +
                "transactions (base64 borsh or JSON).",
        ),
    tx: zObject.optional().describe(
        "xrpl: the transaction JSON (required for xrpl); near: " +
            "{ signerId, receiverId, actions } (wallet-selector JSON).",
    ),
    nep413: zObject.optional().describe(
        "near: a NEAR Intents message about to be signed " +
            "({ message, recipient, nonce }).",
    ),
    network: z.enum(["xrpl:0", "xrpl:1", "stellar:pubnet", "stellar:testnet"])
        .optional().describe(
            "xrpl: the ledger (default xrpl:0, mainnet); stellar: " +
                "stellar:pubnet (default) or stellar:testnet.",
        ),
    origin: z.string().optional().describe(
        "Optional: the site asking for the signature (URL or hostname); a " +
            "domain under 30 days old is orange.",
    ),
    intent: z.string().max(500).optional().describe(
        "Optional: what the agent is trying to do, in one sentence; signing " +
            "that would do more or something else is flagged orange.",
    ),
    x402: zObject.optional().describe(
        "Optional, EIP-3009 payments only: the x402 payment requirements " +
            "being paid (one entry of the 402 challenge's accepts list); " +
            "amount and payee are checked against the signature.",
    ),
    mandate: zObject.optional().describe(
        "Optional, EIP-3009 payments only: the spending mandate the agent " +
            "pays under (x402-mandate/1: { mandate, alg, sig, paymentId }).",
    ),
    lang: z.enum(["en", "nl"]).optional().describe(
        "Language of the explanation (default en).",
    ),
});
