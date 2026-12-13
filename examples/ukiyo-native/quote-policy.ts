// Reused from Ukiyo core machine-client-policy.ts; only DomainError import adapted.
import { createHash } from "node:crypto";
class DomainError extends Error {
    constructor(readonly code: string, message: string) {
        super(message);
    }
}
export function canonical(v: unknown): string {
    if (v === null || typeof v === "string" || typeof v === "boolean") {
        return JSON.stringify(v);
    }
    if (typeof v === "number" && Number.isSafeInteger(v)) return String(v);
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    if (v && typeof v === "object") {
        return "{" + Object.keys(v).sort().map((k) =>
            JSON.stringify(k) + ":" +
            canonical((v as Record<string, unknown>)[k])
        ).join(",") + "}";
    }
    throw new DomainError("INVALID_QUOTE", "Invalid quote JSON");
}
export type MachineSpendPolicy = {
    origin: string;
    network: string;
    asset: string;
    recipient: string;
    perPaymentMinor: number;
    remainingMinor: number;
};
/** CLI and local MCP must run this before invoking ANY wallet signer. The
 * expected request includes the locally persisted recovery public key. */
export function validateMachineQuote(
    envelope: unknown,
    request: unknown,
    policy: MachineSpendPolicy,
) {
    const e = envelope as { quote?: any; digest?: string }, q = e?.quote;
    const fail = () => {
        throw new DomainError(
            "QUOTE_MISMATCH",
            "Quote differs from the requested purchase or local payment policy",
        );
    };
    if (
        !q || typeof e.digest !== "string" ||
        createHash("sha256").update(canonical(q)).digest("hex") !== e.digest
    ) fail();
    if (
        q.origin !== policy.origin ||
        canonical(q.request) !== canonical(request) ||
        !Number.isSafeInteger(q.amountMinor) || q.amountMinor <= 0 ||
        !Number.isFinite(Date.parse(q.expiresAt)) ||
        Date.parse(q.expiresAt) <= Date.now()
    ) fail();
    if (
        ![policy.perPaymentMinor, policy.remainingMinor].every((x) =>
            Number.isSafeInteger(x) && x >= 0
        ) || q.amountMinor > policy.perPaymentMinor ||
        q.amountMinor > policy.remainingMinor ||
        q.amountMinor > q.request.maxPriceMinor
    ) {
        throw new DomainError(
            "SPEND_CAP_EXCEEDED",
            "Payment exceeds a local cap",
        );
    }
    const r = q.requirements;
    if (q.request.method === "base") {
        if (
            r?.scheme !== "exact" || r.network !== policy.network ||
            String(r.asset).toLowerCase() !== policy.asset.toLowerCase() ||
            String(r.payTo).toLowerCase() !== policy.recipient.toLowerCase() ||
            r.amount !== (BigInt(q.amountMinor) * 10000n).toString()
        ) fail();
    } else {
        if (!["tempo", "solana"].includes(q.request.method)) fail();
        const details = r?.methodDetails;
        const allowed = q.request.method === "tempo"
            ? ["chainId", "feePayer"]
            : ["network", "decimals", "tokenProgram", "recentBlockhash"];
        if (
            !details || Object.keys(details).some((k) =>
                !allowed.includes(k)
            ) || details.feePayer === true || r.splits ||
            r.decimals !== undefined && r.decimals !== 6
        ) fail();
        if (
            q.request.method === "solana" &&
            (details.decimals !== 6 ||
                details.tokenProgram &&
                    details.tokenProgram !==
                        "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA")
        ) fail();
        const chain = q.request.method === "tempo"
            ? `eip155:${r?.methodDetails?.chainId}`
            : r?.methodDetails?.network === "devnet"
            ? "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1"
            : r?.methodDetails?.network === "mainnet"
            ? "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp"
            : "";
        if (
            chain !== policy.network || r?.currency !== policy.asset ||
            r?.recipient !== policy.recipient ||
            r?.amount !== (BigInt(q.amountMinor) * 10000n).toString()
        ) fail();
    }
    return {
        digest: e.digest!,
        amountMinor: q.amountMinor as number,
        quote: q,
    };
}

export const machineQuoteDigest = (value: unknown) =>
    createHash("sha256").update(canonical(value)).digest("hex");
