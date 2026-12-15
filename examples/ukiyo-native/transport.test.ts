import { assert, assertEquals, assertRejects } from "@std/assert";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { verifyTypedData } from "viem";
import { CompactEncrypt, importJWK } from "jose";
import { type NativeHost, nativePaymentTransport } from "./transport.ts";
import { machineQuoteDigest as digest } from "./quote-policy.ts";
import {
    fixtureReader,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";
import type { OwnedResource } from "@shared/core";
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

const buy = "ukiyo#api/machine/gpu-blocks";
/** Test-only durable private file store + simulated Monid ledger. NOT a hosted Monid adapter. */
async function setup(
    options: {
        expectedGpu?: string;
        deny?: boolean;
        statusCode?: number;
        terminateCodes?: number[];
        quoteCode?: number;
        badWire?: boolean;
        debitFailure?: boolean;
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
        wire: any,
        signedData: any;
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
                signedData = args;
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
                if (options.debitFailure) throw Error("DEBIT_PENDING");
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
            assertEquals(body.gpu, options.expectedGpu ?? "RTX 4090");
            if (!headers.has("payment-signature")) {
                assertEquals(headers.has("authorization"), false);
                if (options.quoteCode) return response({}, options.quoteCode);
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
            if (options.badWire) {
                const damaged = JSON.parse(
                    atob(headers.get("payment-signature")!),
                );
                damaged.payload.signature = "0x" + "00".repeat(65);
                headers.set("payment-signature", btoa(JSON.stringify(damaged)));
            }
            assertEquals(body, acceptedBody);
            const payload = JSON.parse(atob(headers.get("payment-signature")!));
            assertEquals(
                payload.payload.authorization.from.toLowerCase(),
                account.address.toLowerCase(),
            );
            assertEquals(payload.payload.authorization.value, "1000000");
            const auth = payload.payload.authorization;
            assertEquals(auth.to.toLowerCase(), recipient.toLowerCase());
            assert(
                await verifyTypedData({
                    ...signedData,
                    message: {
                        ...auth,
                        value: BigInt(auth.value),
                        validAfter: BigInt(auth.validAfter),
                        validBefore: BigInt(auth.validBefore),
                    },
                    address: account.address,
                    signature: payload.payload.signature,
                }),
            );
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
            const code = options.terminateCodes?.shift();
            if (code) return response({}, code);
            terminated = true;
            if (options.terminateAccepted) {
                return response({
                    purchaseId: envelope.digest,
                    purchase: { status: "TERMINATING" },
                }, 202);
            }
        }
        if (path.endsWith("/status") && options.statusCode) {
            return response({}, options.statusCode);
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
        return await (await engine(scope).load(await testSealedUnit(id))).run(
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
            await testSealedUnit("ukiyo#gpu/terminate/{id}"),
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
            await (await engine.load(await testSealedUnit(buy))).run({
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
                await (await e.load(await testSealedUnit(buy))).run({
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

async function ownedRental(f: Awaited<ReturnType<typeof setup>>) {
    const r = await f.run(buy, { body: input });
    const { resource, externalId, data } = r.resources!.provisions![0];
    f.owned.push({ resource, externalId, data });
    return {
        pathParams: { id: externalId },
        body: { terminateAuthorized: true },
    };
}

Deno.test("poll reports permanent status or terminate errors and completes a reconciled retry", async () => {
    for (
        const [statusCode, retry, expected] of [
            [403, 0, 403],
            [0, 403, 403],
            [0, 0, 200],
            [408, 0, 0],
            [0, 429, 0],
        ]
    ) {
        const f = await setup({ statusCode, terminateCodes: [429, retry] });
        try {
            const args = await ownedRental(f);
            const endpoint = await f.engine().load(
                await testSealedUnit("ukiyo#gpu/terminate/{id}"),
            );
            const pending = await endpoint.start(args);
            assert(pending.kind === "RUNNING");
            f.finish();
            const result = await endpoint.poll(args, pending.state);
            if (!expected) {
                assertEquals(result.kind, "RUNNING");
                continue;
            }
            assert(result.kind === "COMPLETED");
            assertEquals(result.httpStatus, expected);
            assertEquals(
                result.resources?.releases?.[0]?.externalId,
                expected === 200 ? f.purchaseId : undefined,
            );
        } finally {
            await f.cleanup();
        }
    }
});

Deno.test("resource hook checks status after acknowledgement and waits for verified credit", async () => {
    const f = await setup({ terminateAccepted: true });
    try {
        await ownedRental(f);
        const resource = await f.engine().loadResource(
            await testResourceUnit("ukiyo/gpu"),
        );
        await assertRejects(() => resource.release(f.owned[0]));
        assertEquals(f.credits.size, 0);
        f.finish();
        assertEquals(await resource.release(f.owned[0]), { released: true });
        assertEquals(f.credits.size, 1);
    } finally {
        await f.cleanup();
    }
});

Deno.test("invalid model does not consume request ID", async () => {
    const f = await setup();
    try {
        await assertRejects(() =>
            f.run(buy, { body: { ...input, gpu: "unknown" } })
        );
        assertEquals(f.purchaseId, undefined);
        assertEquals((await f.run(buy, { body: input })).httpStatus, 200);
    } finally {
        await f.cleanup();
    }
});

Deno.test("unsigned success cannot provision a resource", async () => {
    for (const quoteCode of [200, 202]) {
        const f = await setup({ quoteCode });
        try {
            const r = await f.run(buy, { body: input });
            assertEquals(r.httpStatus, 502);
            assertEquals(r.resources, undefined);
            assertEquals(f.stats.signed, 0);
        } finally {
            await f.cleanup();
        }
    }
});

Deno.test("only expired unsigned quotes refresh, with a new authorization", async () => {
    const options = { deny: true };
    const f = await setup(options);
    const now = Date.now;
    try {
        await assertRejects(() => f.run(buy, { body: input }));
        const original = f.purchaseId;
        assert(original);
        Date.now = () => now() + 120000;
        await assertRejects(() => f.run(buy, { body: input }));
        assert(original !== f.purchaseId);
        assertEquals(f.stats.signed, 0);
        options.deny = false;
        assertEquals((await f.run(buy, { body: input })).httpStatus, 200);
        assertEquals(f.stats.signed, 1);
    } finally {
        Date.now = now;
        await f.cleanup();
    }
});

Deno.test("expired signed intent allows recovery but never another POST", async () => {
    for (const lost of [false, true]) {
        const f = await setup({ pending: !lost, lost });
        const now = Date.now;
        try {
            const endpoint = await f.engine().load(await testSealedUnit(buy));
            if (lost) {
                await assertRejects(() => endpoint.start({ body: input }));
            } else {assertEquals(
                    (await endpoint.start({ body: input })).kind,
                    "RUNNING",
                );}
            Date.now = () => now() + 120000;
            const r = await f.run(buy, { body: input });
            assertEquals(r.httpStatus, lost ? 200 : 409);
            assertEquals(f.stats, {
                signed: 1,
                posts: 1,
                debits: lost ? 1 : 0,
                credits: 0,
            });
        } finally {
            Date.now = now;
            await f.cleanup();
        }
    }
});

Deno.test("failed settlement prevents delivery and refund until same-intent debit succeeds", async () => {
    const options = { debitFailure: true };
    const f = await setup(options);
    try {
        await assertRejects(() => f.run(buy, { body: input }));
        assert(f.purchaseId);
        f.owned.push({
            resource: "ukiyo/gpu",
            externalId: f.purchaseId,
            data: {},
        });
        f.finish();
        for (
            const [action, body] of [["credentials", {
                credentialsAuthorized: true,
            }], ["terminate", { terminateAuthorized: true }]] as const
        ) {
            const r = await f.run("ukiyo#gpu/" + action + "/{id}", {
                pathParams: { id: f.purchaseId },
                body,
            });
            assertEquals(r.httpStatus, 409);
        }
        assertEquals(f.secrets.size, 0);
        assertEquals(f.credits.size, 0);
        options.debitFailure = false;
        assertEquals((await f.run(buy, { body: input })).httpStatus, 200);
        assertEquals(f.stats, { signed: 1, posts: 1, debits: 1, credits: 0 });
    } finally {
        await f.cleanup();
    }
});

Deno.test("fake supplier rejects a corrupted wire signature", async () => {
    const f = await setup({ badWire: true });
    try {
        await assertRejects(() => f.run(buy, { body: input }));
        assertEquals(f.stats, { signed: 1, posts: 1, debits: 0, credits: 0 });
    } finally {
        await f.cleanup();
    }
});

Deno.test("reserved ledger suffix cannot collide with a purchase ID", async () => {
    const f = await setup();
    try {
        await assertRejects(() =>
            f.run(buy, { body: { ...input, requestId: "demo:refund" } })
        );
        assertEquals(f.purchaseId, undefined);
        assertEquals(f.stats.signed, 0);
    } finally {
        await f.cleanup();
    }
});
Deno.test("RTX 5090 accepts compact input and sends the current class name", async () => {
    const f = await setup({ expectedGpu: "RTX 5090" });
    try {
        assertEquals(
            (await f.run(buy, { body: { ...input, gpu: "RTX5090" } }))
                .httpStatus,
            200,
        );
    } finally {
        await f.cleanup();
    }
});
