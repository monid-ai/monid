import { z } from "zod";

/**
 * presign-guard POST /v1/check body (openapi.json, 2026-12-16). The common
 * fields per `type` are listed; presign-guard validates the combination
 * and answers 400 with the missing field when one is absent.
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

export const zPresignCheckBody = z.object({
    type: z.enum(TYPES).describe(
        "What the agent is about to sign: approval (ERC-20 allowance), " +
            "transaction (EVM call), signature (EIP-712 typed data, e.g. a " +
            "Permit or an x402 EIP-3009 payment), authorization (EIP-7702), " +
            "message (personal_sign), or a solana, xrpl, algorand, stellar " +
            "or near transaction.",
    ),
    chainId: z.number().int().positive().optional().describe(
        "EVM chain id; required for approval, transaction, signature and " +
            "authorization. Example: 8453 (Base).",
    ),
    token: z.string().min(1).optional().describe(
        "approval: the token contract.",
    ),
    spender: z.string().min(1).optional().describe(
        "approval: who gets the allowance.",
    ),
    amount: z.string().regex(/^\d+$/).optional().describe(
        "approval: amount in base units (0 = revoke).",
    ),
    to: z.string().min(1).optional().describe("transaction: target contract."),
    data: z.string().regex(/^0x[0-9a-fA-F]*$/).optional().describe(
        "transaction: 0x-prefixed calldata.",
    ),
    value: z.string().regex(/^\d+$/).optional().describe(
        "transaction: native value in wei.",
    ),
    from: z.string().min(1).optional().describe(
        "transaction, optional: the sending wallet; with it the transaction " +
            "is simulated and the balance changes are returned.",
    ),
    typedData: z.union([z.record(z.string(), z.unknown()), z.string()])
        .optional().describe(
            "signature: the eth_signTypedData_v4 payload (Permit, Permit2, " +
                "EIP-3009 x402 payment, Seaport).",
        ),
    address: z.string().min(1).optional().describe(
        "authorization: the contract the EIP-7702 authorization delegates to.",
    ),
    message: z.string().min(1).optional().describe(
        "message: the text or 0x-hex about to be signed.",
    ),
    transaction: z.string().min(1).max(12000).optional().describe(
        "solana / xrpl / stellar: the serialized transaction (base64, or " +
            "hex / JSON for xrpl).",
    ),
    transactions: z.array(z.string().min(1)).max(16).optional().describe(
        "algorand: the atomic group, each base64 msgpack; near: several " +
            "base64 transactions.",
    ),
    network: z.string().min(3).optional().describe(
        "xrpl: the ledger (default xrpl:0); stellar: stellar:pubnet (default) " +
            "or stellar:testnet.",
    ),
    origin: z.string().min(1).optional().describe(
        "Optional: the site asking for the signature (URL or hostname); a " +
            "very new or look-alike domain raises the verdict.",
    ),
    intent: z.string().min(1).max(500).optional().describe(
        "Optional: what the agent is trying to do, in one sentence; a " +
            "mismatch with the transaction is flagged.",
    ),
});
