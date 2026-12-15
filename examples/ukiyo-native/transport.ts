import { machineGpuName } from "./gpu-models.ts";
import { x402Client } from "@x402/fetch";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { compactDecrypt, exportJWK, generateKeyPair, importJWK } from "jose";
import type {
    PreparedRequest,
    Transport,
    TransportResponse,
} from "@monid/connector-engine";
import {
    canonical,
    machineQuoteDigest as digest,
    type MachineSpendPolicy,
    validateMachineQuote,
} from "./quote-policy.ts";

/** These are REQUIRED host bindings, NOT claims about private Monid API names.
 * A trusted Monid request context supplies scope, wallet and approval. Never accept them from tool input.
 * Ledger calls are idempotent under `key`; settleDebit is the SAME native run debit, not an extra charge.
 */
export interface NativeHost {
    scope: string;
    policy: MachineSpendPolicy;
    signer: Parameters<typeof registerExactEvmScheme>[1]["signer"];
    vault: {
        withRecord<T>(
            scope: string,
            key: string,
            fn: (
                record: Record<string, any>,
                save: () => Promise<void>,
            ) => Promise<T>,
        ): Promise<T>;
        find(scope: string, purchaseId: string): Promise<string | undefined>;
    };
    ledger: {
        authorize(
            input: {
                scope: string;
                key: string;
                amountMinor: number;
                quoteDigest: string;
                expiresAt: string;
            },
        ): Promise<void>;
        settleDebit(
            input: {
                scope: string;
                key: string;
                amountMinor: number;
                purchaseId: string;
            },
        ): Promise<string>;
        verifyRefund(
            input: {
                purchaseId: string;
                network: string;
                asset: string;
                recipient: string;
                amountMinor: number;
                purchase: any;
            },
        ): Promise<string | undefined>;
        creditRefund(
            input: {
                scope: string;
                key: string;
                debitReceipt: string;
                amountMinor: number;
                verifiedReceipt: string;
            },
        ): Promise<string>;
    };
    credentials: {
        deliver(
            scope: string,
            purchaseId: string,
            secret: unknown,
        ): Promise<string>;
    };
}
const ORIGIN = "https://pay.u-kiyo.ai";
const answer = (status: number, body: unknown): TransportResponse => ({
    status,
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
});
export function nativePaymentTransport(
    host: NativeHost,
    fetcher: typeof fetch = fetch,
): Transport {
    if (!host.scope || host.policy.origin !== ORIGIN) {
        throw Error("NATIVE_HOST_BINDING_REQUIRED");
    }
    const binding = digest({
        scope: host.scope,
        origin: host.policy.origin,
        network: host.policy.network,
        asset: host.policy.asset.toLowerCase(),
        recipient: host.policy.recipient.toLowerCase(),
        payer: host.signer.address.toLowerCase(),
    });
    const request = async (
        path: string,
        body?: unknown,
        headers: Record<string, string> = {},
    ) => {
        let res: Response;
        try {
            res = await fetcher(ORIGIN + path, {
                method: body === undefined ? "GET" : "POST",
                redirect: "error",
                headers: { "content-type": "application/json", ...headers },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
                signal: AbortSignal.timeout(30000),
            });
        } catch {
            throw Error("UPSTREAM_REQUEST_UNCERTAIN_RETRY_ORIGINAL_ID");
        }
        let value: any;
        try {
            value = await res.json();
        } catch {
            throw Error("UPSTREAM_JSON_INVALID_CONTENTS_WITHHELD");
        }
        return { status: res.status, value, headers: res.headers };
    };
    async function buy(req: PreparedRequest) {
        const input = req.body as Record<string, any>, key = input.requestId;
        return host.vault.withRecord(host.scope, key, async (p, save) => {
            if (p.binding && p.binding !== binding) {
                throw Error("WALLET_POLICY_MISMATCH");
            }
            if (p.input && canonical(p.input) !== canonical(input)) {
                throw Error("IDEMPOTENCY_CONFLICT");
            }
            const gpu = machineGpuName(input.gpu);
            if (!gpu) throw Error("UNSUPPORTED_GPU_MODEL");
            if (!p.input) {
                const pair = await generateKeyPair("ECDH-ES", {
                    extractable: true,
                });
                p.binding = binding;
                p.input = input;
                p.publicKey = await exportJWK(pair.publicKey);
                p.privateKey = await exportJWK(pair.privateKey);
                await save();
            }
            const body = {
                ...input,
                gpu,
                source: "organic",
                method: "base",
                recoveryKey: {
                    kty: p.publicKey.kty,
                    crv: p.publicKey.crv,
                    x: p.publicKey.x,
                    y: p.publicKey.y,
                },
            };
            // Only an unsigned intent may get a fresh quote. Authorization
            // must bind the new digest before any signing.
            if (
                !p.envelope || (!p.payment &&
                    Date.parse(p.envelope.quote.expiresAt) <= Date.now())
            ) {
                const quote = await request("/api/machine/gpu-blocks", body);
                if (quote.status !== 402) {
                    return answer(quote.status >= 400 ? quote.status : 502, {
                        error: "EXPECTED_BINDING_QUOTE",
                    });
                }
                validateMachineQuote(quote.value, body, host.policy);
                const required = JSON.parse(
                    atob(quote.headers.get("payment-required") ?? ""),
                );
                if (
                    required.x402Version !== 2 ||
                    required.resource?.url !==
                        ORIGIN + "/api/machine/gpu-blocks" ||
                    canonical(required.accepts) !==
                        canonical([quote.value.quote.requirements])
                ) throw Error("X402_WIRE_QUOTE_MISMATCH");
                p.envelope = quote.value;
                p.required = required;
                p.purchaseId = quote.value.digest;
                await save();
            }
            if (!p.payment) {
                validateMachineQuote(p.envelope, body, host.policy);
                await host.ledger.authorize({
                    scope: host.scope,
                    key,
                    amountMinor: p.envelope.quote.amountMinor,
                    quoteDigest: p.purchaseId,
                    expiresAt: p.envelope.quote.expiresAt,
                });
                validateMachineQuote(p.envelope, body, host.policy);
                const client = registerExactEvmScheme(new x402Client(), {
                    signer: host.signer,
                });
                p.payment = await client.createPaymentPayload(p.required);
                await save(); // durable BEFORE any submission
            }
            if (!p.accessToken) {
                // Recovery can rescue a committed purchase after a lost response without another payment.
                const recovered = await request(
                    `/api/machine/quotes/${p.purchaseId}/recovery`,
                );
                if (recovered.status === 200 && recovered.value.encrypted) {
                    let result;
                    try {
                        const plaintext = await compactDecrypt(
                            recovered.value.encrypted,
                            await importJWK(p.privateKey, "ECDH-ES"),
                        );
                        result = JSON.parse(
                            new TextDecoder().decode(plaintext.plaintext),
                        );
                    } catch {
                        throw Error("RECOVERY_INVALID_CONTENTS_WITHHELD");
                    }
                    if (
                        result.purchaseId !== p.purchaseId ||
                        typeof result.accessToken !== "string"
                    ) throw Error("RECOVERY_PURCHASE_MISMATCH");
                    p.accessToken = result.accessToken;
                    await save();
                } else if (![202, 404].includes(recovered.status)) {
                    throw Error("RECOVERY_UNAVAILABLE_RETRY_SAME_REQUEST");
                }
            }
            if (!p.accessToken) {
                // Recover first even after expiry. Never replay a signed
                // payment outside its approved hold or sign a replacement.
                if (Date.parse(p.envelope.quote.expiresAt) <= Date.now()) {
                    return answer(409, {
                        error: "HOLD_EXPIRED_RECOVER_ORIGINAL_PURCHASE",
                        purchaseId: p.purchaseId,
                    });
                }
                validateMachineQuote(p.envelope, body, host.policy);
                const paid = await request("/api/machine/gpu-blocks", body, {
                    "payment-signature": btoa(JSON.stringify(p.payment)),
                });
                if (paid.status === 202) {
                    await save();
                    return answer(202, {
                        purchaseId: p.purchaseId,
                        state: "PAYMENT_PENDING",
                    });
                }
                if (paid.status !== 200) {
                    return answer(paid.status, {
                        error: "PAYMENT_NOT_CONFIRMED_RETRY_SAME_REQUEST",
                    });
                }
                if (
                    paid.value.purchaseId !== p.purchaseId ||
                    typeof paid.value.accessToken !== "string"
                ) throw Error("PAID_PURCHASE_MISMATCH");
                p.accessToken = paid.value.accessToken;
                await save();
            }
            if (!p.debitReceipt) {
                const receipt = await host.ledger.settleDebit({
                    scope: host.scope,
                    key,
                    amountMinor: p.envelope.quote.amountMinor,
                    purchaseId: p.purchaseId,
                });
                if (!receipt?.trim()) throw Error("MISSING_DEBIT_RECEIPT");
                p.debitReceipt = receipt;
                await save();
            }
            return answer(200, {
                purchaseId: p.purchaseId,
                state: "PURCHASED",
                payment: {
                    debitedMinor: p.envelope.quote.amountMinor,
                    receipt: p.debitReceipt,
                    idempotencyKey: key,
                },
                note:
                    "Poll status for ACTIVE. This receipt is the native debit; do not apply a second debit from usage.",
            });
        });
    }
    async function action(id: string, action: string, body: any) {
        const key = await host.vault.find(host.scope, id);
        if (!key) return answer(404, { error: "NOT_OWNED" });
        return host.vault.withRecord(host.scope, key, async (p, save) => {
            if (p.binding !== binding) throw Error("WALLET_POLICY_MISMATCH");
            if (!p.accessToken || !p.debitReceipt) {
                return answer(409, {
                    error: "PAYMENT_PENDING_RETRY_ORIGINAL_PURCHASE",
                });
            }
            if (action === "terminate" && body?.terminateAuthorized !== true) {
                return answer(403, {
                    error: "TERMINATION_AUTHORIZATION_REQUIRED",
                });
            }
            const res = await request(
                `/api/machine/quotes/${id}/actions/${action}`,
                {},
                { authorization: `Bearer ${p.accessToken}` },
            );
            if (res.status !== 200) {
                return answer(res.status, { error: "PURCHASE_ACTION_FAILED" });
            }
            if (res.value.purchaseId !== id) throw Error("PURCHASE_MISMATCH");
            const purchase = res.value.purchase ?? {};
            let credentialHandle;
            if (
                body?.credentialsAuthorized === true &&
                purchase.status === "ACTIVE" && purchase.access
            ) {
                credentialHandle = await host.credentials.deliver(
                    host.scope,
                    id,
                    purchase.access,
                );
            }
            // Strict output allowlist: provider access/privateKey/accessToken never reach engine state or output.
            const clean: Record<string, unknown> = {};
            for (
                const k of [
                    "status",
                    "chargeFinal",
                    "chargedMinor",
                    "refundedMinor",
                    "refundStatus",
                    "currency",
                    "endedAt",
                    "destructionConfirmed",
                    "failureReason",
                    "failureMessage",
                ]
            ) if (purchase[k] !== undefined) clean[k] = purchase[k];
            const prepaid = p.envelope.quote.amountMinor,
                charged = Number(purchase.chargedMinor),
                refunded = Number(purchase.refundedMinor);
            const final = purchase.status === "TERMINATED" &&
                purchase.destructionConfirmed === true &&
                (purchase.chargeFinal === true ||
                    ["COMPLETED", "NOT_REQUIRED"].includes(
                        purchase.refundStatus,
                    ));
            const expectedRefund = prepaid - charged;
            if (
                final &&
                (!Number.isSafeInteger(charged) ||
                    !Number.isSafeInteger(refunded) || charged < 0 ||
                    charged > prepaid || refunded < 0 ||
                    refunded > expectedRefund)
            ) throw Error("FINAL_BILLING_INCONSISTENT");
            if (
                final && purchase.refundStatus === "COMPLETED" &&
                refunded !== expectedRefund
            ) throw Error("FINAL_REFUND_INCONSISTENT");
            if (
                final && expectedRefund > 0 &&
                purchase.refundStatus === "COMPLETED" && !p.refundReceipt
            ) {
                const verified = await host.ledger.verifyRefund({
                    purchaseId: id,
                    network: host.policy.network,
                    asset: host.policy.asset,
                    recipient: host.signer.address,
                    amountMinor: expectedRefund,
                    purchase,
                });
                if (verified) {
                    p.refundReceipt = await host.ledger.creditRefund({
                        scope: host.scope,
                        key: key + ":refund",
                        debitReceipt: p.debitReceipt,
                        amountMinor: expectedRefund,
                        verifiedReceipt: verified,
                    });
                    await save();
                }
            }
            const reconciled = final &&
                (expectedRefund === 0 || !!p.refundReceipt);
            return answer(200, {
                purchaseId: id,
                purchase: clean,
                ...(credentialHandle ? { credentialHandle } : {}),
                reconciled,
                ...(p.refundReceipt ? { refundReceipt: p.refundReceipt } : {}),
            });
        });
    }
    return {
        async execute(req) {
            const u = new URL(req.url);
            if (req.provider !== "ukiyo" || u.origin !== ORIGIN) {
                throw Error(
                    "EGRESS_REFUSED",
                );
            }
            if (
                req.method === "GET" &&
                ["/api/v1/offers", "/api/pricing"].includes(u.pathname)
            ) {
                const r = await request(u.pathname);
                return answer(r.status, r.value);
            }
            if (
                req.method === "POST" &&
                u.pathname === "/api/machine/gpu-blocks"
            ) return buy(req);
            const match = u.pathname.match(
                /^\/api\/machine\/quotes\/([0-9a-f]{64})\/actions\/(status|terminate)$/,
            );
            if (req.method === "POST" && match) {
                return action(
                    match[1],
                    match[2],
                    req.body,
                );
            }
            throw Error("UNSUPPORTED_NATIVE_OPERATION");
        },
    };
}
