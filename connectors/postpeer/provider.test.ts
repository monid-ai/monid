import { assertEquals, assertRejects } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    fixtureReader,
    liveSkip,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import type { Json } from "@shared/core";
import samples from "./schema/samples.json" with { type: "json" };

function workspace(
    id: string,
    write: boolean,
    credentialId = id,
    token = "test-" + id,
) {
    const calls: Request[] = [];
    const engine = new Engine({
        resources: fixtureReader([{
            resource: "postpeer/connection",
            externalId: id,
            data: { write },
        }]),
        transport: directTransport({
            params: () =>
                Promise.resolve({
                    connectionId: credentialId,
                    accessToken: token,
                }),
            fetch: (input, init) => {
                calls.push(new Request(input, init));
                const result = {
                    content: [{
                        type: "text",
                        text: JSON.stringify({ ok: true }),
                    }],
                };
                return Promise.resolve(
                    new Response(
                        "event: message\r\ndata: " +
                            JSON.stringify({ jsonrpc: "2.0", id: 1, result }) +
                            "\r\n\r\n",
                    ),
                );
            },
        }),
    });
    return {
        calls,
        run: async (name: string, args: Json, connectionId = id) => {
            const unit = await testSealedUnit("postpeer#" + name);
            return (await engine.load(unit)).run({
                body: { connectionId, arguments: args },
            });
        },
    };
}

Deno.test("PostPeer: every MCP tool dispatches only its fixed name and arguments", async () => {
    const ids = Object.keys((await testBundle()).endpoints).filter((id) =>
        id.startsWith("postpeer#")
    );
    assertEquals(ids.length, 50);
    assertEquals(
        ids.sort(),
        Object.keys(samples).map((name) => "postpeer#" + name).sort(),
    );
    const w = workspace("alpha", true);
    for (const [name, args] of Object.entries(samples)) {
        const result = await w.run(name, args);
        assertEquals(result.httpStatus, 200, name);
        assertEquals(result.output, { ok: true });
        const request = w.calls.shift()!;
        assertEquals(request.url, "https://mcp.postpeer.dev/mcp");
        assertEquals(request.method, "POST");
        assertEquals(request.headers.get("authorization"), "Bearer test-alpha");
        assertEquals(request.headers.has("x-postpeer-connection"), false);
        assertEquals(await request.json(), {
            jsonrpc: "2.0",
            method: "tools/call",
            id: 1,
            params: { name, arguments: args },
        });
    }
});

Deno.test("PostPeer: concurrent workspaces, foreign IDs and read-only grants", async () => {
    const a = workspace("alpha", false), b = workspace("beta", true);
    await Promise.all([
        a.run("list_integrations", {}),
        b.run("list_integrations", {}),
    ]);
    assertEquals(a.calls[0].headers.get("authorization"), "Bearer test-alpha");
    assertEquals(b.calls[0].headers.get("authorization"), "Bearer test-beta");
    assertEquals(
        (await a.run("list_integrations", {}, "beta")).httpStatus,
        404,
    );
    assertEquals(
        (await a.run("create_post", samples.create_post)).httpStatus,
        403,
    );
    assertEquals(
        (await a.run("get_oauth_url", { platform: "linkedin" })).httpStatus,
        403,
    );
    assertEquals(a.calls.length, 1);
});

Deno.test("PostPeer: bad credentials and tool overrides fail before egress", async () => {
    for (
        const w of [
            workspace("alpha", true, "beta"),
            workspace("alpha", true, "alpha", ""),
        ]
    ) {
        await assertRejects(() => w.run("list_posts", {}));
        assertEquals(w.calls.length, 0);
    }
    const w = workspace("alpha", true);
    const invalid: Json[] = [{ name: "delete_post" }, {
        accessToken: "secret",
    }];
    for (const args of invalid) {
        await assertRejects(
            () => w.run("list_platforms", args),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertRejects(
        () => w.run("get_post", { postId: "../profiles" }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(w.calls.length, 0);
});

Deno.test("PostPeer: tool errors, JSON-RPC failures and malformed streams fail closed", async () => {
    const unit = await testSealedUnit("postpeer#list_integrations");
    for (
        const [reply, status] of [
            [
                JSON.stringify({
                    jsonrpc: "2.0",
                    id: 1,
                    result: {
                        isError: true,
                        content: [{
                            type: "text",
                            text: JSON.stringify({
                                _httpStatus: 403,
                                message: "Forbidden",
                            }),
                        }],
                    },
                }),
                403,
            ],
            [
                JSON.stringify({
                    jsonrpc: "2.0",
                    id: 1,
                    error: { code: -32602, message: "Invalid input" },
                }),
                400,
            ],
            ["event: message\ndata: bad data\n\n", 502],
            [
                JSON.stringify({
                    jsonrpc: "2.0",
                    id: 2,
                    result: { content: [{ type: "text", text: "other" }] },
                }),
                502,
            ],
        ] as const
    ) {
        const engine = new Engine({
            resources: fixtureReader([{
                resource: "postpeer/connection",
                externalId: "alpha",
                data: { write: false },
            }]),
            transport: directTransport({
                params: () =>
                    Promise.resolve({
                        connectionId: "alpha",
                        accessToken: "test",
                    }),
                fetch: () => Promise.resolve(new Response(reply)),
            }),
        });
        const result = await (await engine.load(unit)).run({
            body: { connectionId: "alpha", arguments: {} },
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    }
});

Deno.test({
    name: "PostPeer: live read-only platform list",
    ignore: liveSkip("postpeer", ["connectionId", "accessToken"]),
    fn: async () => {
        const connectionId = Deno.env.get(
            "POSTPEER_CREDENTIALS_CONNECTION_ID",
        )!;
        const result = await runEndpoint({
            unit: await testSealedUnit("postpeer#list_platforms"),
            mode: "live",
            input: { body: { connectionId, arguments: {} } },
            resources: [{
                resource: "postpeer/connection",
                externalId: connectionId,
                data: { write: false },
            }],
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(
            Array.isArray((result.output as Record<string, Json>).platforms),
            true,
        );
    },
});
