import { assert, assertEquals, assertRejects } from "@std/assert";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { verifyTypedData } from "viem";
import { CompactEncrypt, importJWK } from "jose";
import { type NativeHost, nativePaymentTransport } from "./transport.ts";
import { machineQuoteDigest as digest } from "./quote-policy.ts";
import { fixtureReader, testBundle } from "@shared/testing";
import { type OwnedResource, sealUnit } from "@shared/core";
import {
    directTransport,
    Engine,
    relayTransport,
} from "@monid/connector-engine";
const origin = "https://pay.u-kiyo.ai",
    asset = "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    recipient = "0x1111111111111111111111111111111111111111";
const input = {
    requestId: "synthetic-native-1",
    kind: "gpu-block",
    gpu: "RTX 4090",
    gpuCount: 1,
    durationSeconds: 600,
    storageGb: 50,
    maxOutputBytes: 1000,
    maxPriceMinor: 100,
    termsAcceptance: {
        accepted: true,
        version: "synthetic",
        sha256: "a".repeat(64),
    },
    privacyAcceptance: {
        accepted: true,
        version: "synthetic",
        sha256: "b".repeat(64),
    },
};
const bundle = await testBundle();
const buy = "ukiyo#api/machine/gpu-blocks";
/** Test-only durable private file store + simulated Monid ledger. NOT a hosted Monid adapter. */
async function setup(
    options: {
        deny?: boolean;
        pending?: boolean;
        terminateAccepted?: boolean;
        lost?: boolean;
        mutate?: (q: any) => void;
    } = {},
) {
    const dir = await Deno.makeTempDir({ prefix: "monid-native-synthetic-" });
    const account = privateKeyToAccount(generatePrivateKey());
    let signed = 0,
        posts = 0,
        paid = false,
        terminated = false,
        refundReady = false,
        verified = true,
        envelope: any,
        acceptedBody: any,
        wire: any;
    const records: Record<string, any> = {};
    let tail = Promise.resolve();
    const vault: NativeHost["vault"] = {
        async withRecord(scope, key, fn) {
            const previous = tail;
            let unlock!: () => void;
            tail = new Promise((r) => unlock = r);
            await previous;
            try {
                const name = digest({ scope, key }),
                    path = dir + "/" + name + ".json";
                let record;
                try {
                    record = JSON.parse(await Deno.readTextFile(path));
                } catch (e) {
                    if (!(e instanceof Deno.errors.NotFound)) throw e;
                    record = {};
                }
                return await fn(record, async () => {
                    records[name] = { scope, key, ...record };
                    await Deno.writeTextFile(path, JSON.stringify(record), {
                        mode: 0o600,
                    });
                });
            } finally {
                unlock();
            }
        },
        async find(scope, id) {
            return Object.values(records).find((r) =>
                r.scope === scope && r.purchaseId === id
            )?.key;
        },
    };
    const debits = new Map<string, number>(),
        credits = new Map<string, number>(),
        holds = new Map<string, number>(),
        secrets = new Map<string, any>();
    const host: NativeHost = {
        scope: "monid-customer-A",
        policy: {
            origin,
            network: "eip155:84532",
            asset,
            recipient,
            perPaymentMinor: 100,
            remainingMinor: 1000,
        },
        vault,
        signer: {
            ...account,
            signTypedData: async (args: any) => {
                signed++;
                const signature = await account.signTypedData(args);
                assert(
                    await verifyTypedData({
                        ...args,
                        address: account.address,
                        signature,
                    }),
                );
                return signature;
            },
        },
        ledger: {
            async authorize(x) {
                if (options.deny) throw Error("MONID_APPROVAL_REQUIRED");
                assertEquals(x.scope, "monid-customer-A");
                holds.set(x.scope + ":" + x.key, x.amountMinor);
            },
            async settleDebit(x) {
                const id = x.scope + ":" + x.key;
                assert(holds.has(id));
                debits.set(id, x.amountMinor);
                return "native-debit:" + id;
            },
            async verifyRefund(x) {
                assertEquals(x.recipient, account.address);
                assertEquals(x.amountMinor, 95);
                return verified
                    ? "verified-chain-refund:" + x.purchaseId
                    : undefined;
            },
            async creditRefund(x) {
                assert(x.debitReceipt.startsWith("native-debit:"));
                credits.set(x.scope + ":" + x.key, x.amountMinor);
                return "native-credit:" + x.key;
            },
        },
        credentials: {
            async deliver(scope, id, secret) {
                const handle = "secret-ref:" + digest({ scope, id });
                secrets.set(handle, { scope, secret });
                return handle;
            },
        },
    };
    const response = (
        value: any,
        status = 200,
        headers?: Record<string, string>,
    ) => new Response(JSON.stringify(value), { status, headers });
    const fetcher: typeof fetch = async (url, init) => {
        const path = new URL(String(url)).pathname,
            headers = new Headers(init?.headers);
        assertEquals(headers.has("x-api-key"), false);
        if (path === "/api/machine/gpu-blocks") {
            const body = JSON.parse(String(init?.body));
            assertEquals(body.source, "organic");
            assertEquals(body.gpu, "RTX 4090");
            if (!headers.has("payment-signature")) {
                assertEquals(headers.has("authorization"), false);
                const quote = {
                    id: "synthetic",
                    origin,
                    request: body,
                    amountMinor: 100,
                    expiresAt: new Date(Date.now() + 60000).toISOString(),
                    requirements: {
                        scheme: "exact",
                        network: "eip155:84532",
                        asset,
                        payTo: recipient,
                        amount: "1000000",
                        maxTimeoutSeconds: 60,
                        extra: { name: "USDC", version: "2" },
                    },
                };
                options.mutate?.(quote);
                envelope = { quote, digest: digest(quote) };
                acceptedBody = body;
                wire = {
                    x402Version: 2,
                    resource: {
                        url: origin + path,
                        description: "GPU",
                        mimeType: "application/json",
                    },
                    accepts: [quote.requirements],
                };
                return response(envelope, 402, {
                    "payment-required": btoa(JSON.stringify(wire)),
                });
            }
            posts++;
            assertEquals(body, acceptedBody);
            const payload = JSON.parse(atob(headers.get("payment-signature")!));
            assertEquals(
                payload.payload.authorization.from.toLowerCase(),
                account.address.toLowerCase(),
            );
            assertEquals(payload.payload.authorization.value, "1000000");
            if (options.pending && posts === 1) {
                return response({
                    purchaseId: envelope.digest,
                    state: "PAYMENT_PENDING",
                }, 202);
            }
            paid = true;
            if (options.lost && posts === 1) {
                throw Error("SYNTHETIC_RESPONSE_LOST_AFTER_SETTLEMENT");
            }
            return response({
                purchaseId: envelope.digest,
                accessToken: "synthetic-purchase-token",
                purchase: { status: "PROVISIONING" },
            });
        }
        if (path.endsWith("/recovery")) {
            if (!paid) return response({ state: "PAYMENT_PENDING" }, 202);
            const encrypted = await new CompactEncrypt(
                new TextEncoder().encode(
                    JSON.stringify({
                        purchaseId: envelope.digest,
                        accessToken: "synthetic-purchase-token",
                    }),
                ),
            ).setProtectedHeader({ alg: "ECDH-ES", enc: "A256GCM" }).encrypt(
                await importJWK(acceptedBody.recoveryKey, "ECDH-ES"),
            );
            return response({ encrypted });
        }
        assertEquals(
            headers.get("authorization"),
            "Bearer synthetic-purchase-token",
        );
        assertEquals(JSON.parse(String(init?.body)), {});
        if (path.endsWith("/terminate")) {
            terminated = true;
            if (options.terminateAccepted) {
                return response({
                    purchaseId: envelope.digest,
                    purchase: { status: "TERMINATING" },
                }, 202);
            }
        }
        return response({
            purchaseId: envelope.digest,
            accessToken: "synthetic-purchase-token",
            purchase: terminated
                ? {
                    status: "TERMINATED",
                    chargeFinal: true,
                    destructionConfirmed: true,
                    chargedMinor: "5",
                    refundedMinor: refundReady ? "95" : "0",
                    refundStatus: refundReady ? "COMPLETED" : "PENDING",
                    currency: "USD",
                }
                : {
                    status: "ACTIVE",
                    access: {
                        host: "127.0.0.1",
                        port: 2222,
                        username: "root",
                        privateKey: "SYNTHETIC_PRIVATE_KEY_NEVER_IN_OUTPUT",
                    },
                },
        });
    };
    const owned: OwnedResource[] = [];
    const engine = (scope = host.scope) =>
        new Engine({
            transport: nativePaymentTransport({ ...host, scope }, fetcher),
            resources: fixtureReader(scope === host.scope ? owned : []),
            sleep: async () => {},
        });
    async function run(id: string, body?: any, scope = host.scope) {
        return await (await engine(scope).load(sealUnit(bundle, id))).run(
            body ?? {},
        );
    }
    return {
        host,
        dir,
        fetcher,
        engine,
        run,
        owned,
        debits,
        credits,
        secrets,
        get purchaseId() {
            return envelope?.digest;
        },
        get stats() {
            return {
                signed,
                posts,
                debits: debits.size,
                credits: credits.size,
            };
        },
        finish: () => refundReady = true,
        verify: (v: boolean) => verified = v,
        cleanup: () => Deno.remove(dir, { recursive: true }),
    };
}
Deno.test("native journey: real x402 signature, pending retry, resource ownership, credentials, termination, confirmed refund", async () => {
    const f = await setup({ pending: true, terminateAccepted: true });
    try {
        const result = await f.run(buy, { body: input });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.credits, { default: 1 });
        const id = (result.output as any).purchaseId;
        const seed = result.resources!.provisions![0];
        f.owned.push({
            resource: seed.resource,
            externalId: seed.externalId,
            data: seed.data,
        });
        assertEquals(f.stats, { signed: 1, posts: 2, debits: 1, credits: 0 });
        const status = await f.run("ukiyo#gpu/status/{id}", {
            pathParams: { id },
        });
        assertEquals((status.output as any).purchase.status, "ACTIVE");
        const access = await f.run("ukiyo#gpu/credentials/{id}", {
            pathParams: { id },
            body: { credentialsAuthorized: true },
        });
        const handle = (access.output as any).credentialHandle;
        assert(f.secrets.has(handle));
        assertEquals(f.secrets.get(handle).scope, f.host.scope);
        assertEquals(
            JSON.stringify([result, status, access]).includes(
                "SYNTHETIC_PRIVATE_KEY",
            ),
            false,
        );
        assertEquals(
            JSON.stringify([result, status, access]).includes(
                "synthetic-purchase-token",
            ),
            false,
        );
        assertEquals(
            (await f.run(
                "ukiyo#gpu/status/{id}",
                { pathParams: { id } },
                "monid-customer-B",
            )).httpStatus,
            404,
        );
        const terminal = await f.engine().load(
            sealUnit(bundle, "ukiyo#gpu/terminate/{id}"),
        );
        const terminationInput = {
            pathParams: { id },
            body: { terminateAuthorized: true },
        };
        const pending = await terminal.start(terminationInput);
        assertEquals(pending.kind, "RUNNING");
        assert(pending.kind === "RUNNING");
        assertEquals(
            (await f.run("ukiyo#gpu/status/{id}", { pathParams: { id } })).usage
                .credits,
            {},
        );
        assertEquals(f.credits.size, 0);
        f.finish();
        f.verify(false);
        assertEquals(
            (await f.run("ukiyo#gpu/status/{id}", { pathParams: { id } }))
                .output && f.credits.size,
            0,
        );
        const waiting = await terminal.poll(terminationInput, pending.state);
        assertEquals(waiting.kind, "RUNNING");
        f.verify(true);
        const ended = await terminal.poll(terminationInput, pending.state);
        assertEquals(ended.kind, "COMPLETED");
        assert(ended.kind === "COMPLETED");
        assertEquals(ended.resources?.releases?.[0]?.externalId, id);
        const final = await f.run("ukiyo#gpu/status/{id}", {
            pathParams: { id },
        });
        assertEquals((final.output as any).reconciled, true);
        await f.run("ukiyo#gpu/status/{id}", { pathParams: { id } });
        await f.run(buy, { body: input });
        assertEquals(f.stats, { signed: 1, posts: 2, debits: 1, credits: 1 });
        assertEquals([...f.debits.values()][0] - [...f.credits.values()][0], 5);
    } finally {
        await f.cleanup();
    }
});
Deno.test("lost paid response: persisted signing state and real JWE recovery avoid a second payment", async () => {
    const f = await setup({ lost: true });
    try {
        await assertRejects(() => f.run(buy, { body: input }));
        const recovered = await f.run(buy, { body: input });
        assertEquals(recovered.httpStatus, 200);
        assertEquals(f.stats, { signed: 1, posts: 1, debits: 1, credits: 0 });
    } finally {
        await f.cleanup();
    }
});
Deno.test("Monid denial prevents wallet signing and payment", async () => {
    const f = await setup({ deny: true });
    try {
        await assertRejects(() => f.run(buy, { body: input }));
        assertEquals(f.stats.signed, 0);
        assertEquals(f.stats.posts, 0);
    } finally {
        await f.cleanup();
    }
});
Deno.test("tampered dynamic quotes fail before authorization/signing", async () => {
    for (
        const mutate of [
            (q: any) => q.amountMinor = 101,
            (q: any) =>
                q.requirements.payTo =
                    "0x2222222222222222222222222222222222222222",
            (q: any) => q.requirements.network = "eip155:8453",
            (q: any) => q.request.recoveryKey.x = "A".repeat(43),
            (q: any) => q.expiresAt = "2000-01-01T00:00:00Z",
        ]
    ) {
        const f = await setup({ mutate });
        try {
            await assertRejects(() => f.run(buy, { body: input }));
            assertEquals(f.stats.signed, 0);
            assertEquals(f.stats.posts, 0);
        } finally {
            await f.cleanup();
        }
    }
});
Deno.test("same request ID with changed GPU intent cannot authorize another payment", async () => {
    const f = await setup();
    try {
        await f.run(buy, { body: input });
        await assertRejects(() =>
            f.run(buy, { body: { ...input, durationSeconds: 601 } })
        );
        assertEquals(f.stats.signed, 1);
    } finally {
        await f.cleanup();
    }
});
Deno.test("public hosted transport produces exact missing-binding error", async () => {
    const engine = new Engine({
        transport: relayTransport({
            relayUrl: "https://example.invalid",
            callerAuth: async () => "",
        }),
        resources: fixtureReader([]),
    });
    const error = await assertRejects(() =>
        (async () =>
            await (await engine.load(sealUnit(bundle, buy))).run({
                body: input,
            }))()
    );
    assertEquals((error as any).code, "NOT_IMPLEMENTED");
});

Deno.test("transport itself enforces ownership even without an engine reader", async () => {
    const f = await setup();
    try {
        await f.run(buy, { body: input });
        const r = await nativePaymentTransport({
            ...f.host,
            scope: "monid-customer-B",
        }, f.fetcher).execute({
            provider: "ukiyo",
            method: "POST",
            url: origin + "/api/machine/quotes/" + f.purchaseId +
                "/actions/status",
            headers: {},
            query: {},
            body: {},
            timeouts: { requestMs: 1000 },
        });
        assertEquals(r.status, 404);
    } finally {
        await f.cleanup();
    }
});
Deno.test("persisted payment cannot be moved to a different Monid payer wallet", async () => {
    const f = await setup();
    try {
        await f.run(buy, { body: input });
        const other = privateKeyToAccount(generatePrivateKey());
        const e = new Engine({
            transport: nativePaymentTransport(
                { ...f.host, signer: other },
                f.fetcher,
            ),
            resources: fixtureReader([]),
        });
        await assertRejects(() =>
            (async () =>
                await (await e.load(sealUnit(bundle, buy))).run({
                    body: input,
                }))()
        );
        assertEquals(f.stats.signed, 1);
    } finally {
        await f.cleanup();
    }
});

Deno.test("deployed API canonical defaults and compact GPU names match the binding quote", async () => {
    const f = await setup();
    try {
        const result = await f.run(buy, {
            body: { ...input, gpu: "nvidia RTX4090" },
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(f.stats.signed, 1);
    } finally {
        await f.cleanup();
    }
});
