import { assert, assertEquals } from "@std/assert";
import { directTransport } from "@monid/connector-engine";
import { testBundle } from "@shared/testing";
import {
    createMemoryResourceStore,
    createMcpHandler,
    serveStdio,
} from "./mcp.ts";

Deno.test("mcp: initialize + tools/list respects --read-only", async () => {
    const bundle = await testBundle();
    const ro = createMcpHandler({ bundle, readOnly: true });
    const init = await ro.handleMessage({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-03-26" },
    });
    assertEquals(
        (init?.result as { protocolVersion: string }).protocolVersion,
        "2025-03-26",
    );

    const roTools = await ro.handleMessage({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
    });
    const roNames = (roTools?.result as { tools: { name: string }[] }).tools
        .map((t) => t.name);
    assert(!roNames.includes("monid_run"));
    assert(roNames.includes("monid_discover"));
    assert(roNames.includes("monid_inspect"));
    assert(roNames.includes("monid_estimate"));
    assert(roNames.includes("monid_resources"));

    const rw = createMcpHandler({ bundle, readOnly: false });
    const rwTools = await rw.handleMessage({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/list",
    });
    const rwNames = (rwTools?.result as { tools: { name: string }[] }).tools
        .map((t) => t.name);
    assert(rwNames.includes("monid_run"));
});

Deno.test("mcp: monid_discover annotates credential readiness and respects configuredOnly", async () => {
    const bundle = await testBundle();
    const handler = createMcpHandler({
        bundle,
        credentialsPresent: (provider) => provider === "exa",
    });

    const res = await handler.handleMessage({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
            name: "monid_discover",
            arguments: { query: "search", configuredOnly: true, limit: 10 },
        },
    });
    const payload = JSON.parse(
        (res?.result as { content: { text: string }[] }).content[0].text,
    );
    assert(payload.totalMatched > 0);
    for (
        const item of payload.results as Array<{
            provider: string;
            credentialsConfigured: boolean;
        }>
    ) {
        assertEquals(item.provider, "exa");
        assertEquals(item.credentialsConfigured, true);
    }
});

Deno.test("mcp: monid_inspect and monid_estimate work with zero network", async () => {
    const bundle = await testBundle();
    const handler = createMcpHandler({
        bundle,
        credentialsPresent: () => false,
    });

    const inspectRes = await handler.handleMessage({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
            name: "monid_inspect",
            arguments: { id: "exa#search" },
        },
    });
    const inspected = JSON.parse(
        (inspectRes?.result as { content: { text: string }[] }).content[0].text,
    );
    assertEquals(inspected.id, "exa#search");
    assertEquals(inspected.credentials.configured, false);
    assert(inspected.inputSchema.body !== undefined);

    const estRes = await handler.handleMessage({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
            name: "monid_estimate",
            arguments: {
                endpointId: "exa#search",
                body: { query: "deno mcp server", numResults: 5 },
            },
        },
    });
    const estPayload = JSON.parse(
        (estRes?.result as { content: { text: string }[] }).content[0].text,
    );
    assertEquals(estPayload.endpointId, "exa#search");
    assert(typeof estPayload.usage.credits.default === "number");
});

Deno.test("mcp: monid_run enforces --max-credits before hitting transport, and executes when within budget", async () => {
    const bundle = await testBundle();
    let fetchCalls = 0;

    const handler = createMcpHandler({
        bundle,
        maxCredits: 0,
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => {
                fetchCalls++;
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            results: [{
                                title: "Exa",
                                url: "https://exa.ai",
                            }],
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    });

    const blocked = await handler.handleMessage({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
            name: "monid_run",
            arguments: {
                endpointId: "exa#search",
                body: { query: "test", numResults: 5 },
            },
        },
    });
    assertEquals((blocked?.result as { isError?: boolean }).isError, true);
    assertEquals(fetchCalls, 0);

    // Within budget: tinyfish#search is FREE (0 credits)
    const allowed = await handler.handleMessage({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
            name: "monid_run",
            arguments: {
                endpointId: "tinyfish#search",
                queryParams: { query: "monid" },
            },
        },
    });
    assertEquals((allowed?.result as { isError?: boolean }).isError, undefined);
    assertEquals(fetchCalls, 1);
});

Deno.test("mcp: serveStdio frames newline-delimited JSON-RPC over streams", async () => {
    const bundle = await testBundle();
    const handler = createMcpHandler({ bundle, readOnly: true });

    const encoder = new TextEncoder();
    const input = new ReadableStream<Uint8Array>({
        start(controller) {
            controller.enqueue(
                encoder.encode(
                    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }) +
                        "\n" +
                        JSON.stringify({
                            jsonrpc: "2.0",
                            method: "notifications/initialized",
                        }) +
                        "\n",
                ),
            );
            controller.close();
        },
    });

    const chunks: Uint8Array[] = [];
    const output = new WritableStream<Uint8Array>({
        write(chunk) {
            chunks.push(chunk);
        },
    });

    await serveStdio(handler, input, output);
    const decoded = new TextDecoder().decode(
        new Uint8Array(chunks.flatMap((c) => [...c])),
    );
    assertEquals(
        decoded,
        JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }) + "\n",
    );
});

Deno.test("mcp: monid_discover filters before limit and reports exact totalMatched vs returnedCount", async () => {
    const bundle = await testBundle();
    const handler = createMcpHandler({
        bundle,
        credentialsPresent: (provider) => provider === "tinyfish",
    });

    const res = await handler.handleMessage({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
            name: "monid_discover",
            arguments: { query: "", configuredOnly: true, limit: 1 },
        },
    });
    const payload = JSON.parse(
        (res?.result as { content: { text: string }[] }).content[0].text,
    );
    assertEquals(payload.totalMatched, 2);
    assertEquals(payload.returnedCount, 1);
    assertEquals(payload.results.length, 1);
    assertEquals(payload.results[0].provider, "tinyfish");
});

Deno.test("mcp: monid_run returns INVALID_INPUT on malformed pathParams and preserves run when persist fails", async () => {
    const bundle = await testBundle();
    let fetchCalls = 0;

    const handler = createMcpHandler({
        bundle,
        resourceStore: {
            owned: () => Promise.resolve([]),
            list: () => Promise.resolve([]),
            persist: () => Promise.reject(new Error("kv disk full")),
        },
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => {
                fetchCalls++;
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            results: [{ title: "Exa", url: "https://exa.ai" }],
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    });

    const bad = await handler.handleMessage({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
            name: "monid_run",
            arguments: {
                endpointId: "exa#search",
                pathParams: { voice_id: 123 },
            },
        },
    });
    const badText = (bad?.result as { content: { text: string }[] }).content[0]
        .text;
    assertEquals((bad?.result as { isError?: boolean }).isError, true);
    assert(badText.includes("INVALID_INPUT"));
    assertEquals(fetchCalls, 0);

    // Even when persist would fail, a run with no resources succeeds cleanly;
    // test a resources-producing failure directly using heygen#voices/delete.
    const voiceId = "c10e0000000000000000000000000001";
    const mem = createMemoryResourceStore([
        {
            resource: "heygen/voice",
            externalId: voiceId,
            data: { name: "clone" },
        },
    ]);
    let deleteStatus = 500;
    const releaseSeen: Array<{ method: string; url: string }> = [];
    const releaseHandler = createMcpHandler({
        bundle,
        resourceStore: mem,
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                releaseSeen.push({
                    method: (init as RequestInit | undefined)?.method ?? "GET",
                    url: String(input),
                });
                return Promise.resolve(
                    new Response(JSON.stringify({ ok: deleteStatus === 200 }), {
                        status: deleteStatus,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    });

    // First attempt: release hook fails (HTTP 500) → row stays owned, run result preserved
    const failRes = await releaseHandler.handleMessage({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
            name: "monid_run",
            arguments: {
                endpointId: "heygen#voices/delete",
                pathParams: { voice_id: voiceId },
                queryParams: {},
            },
        },
    });
    assertEquals((failRes?.result as { isError?: boolean }).isError, undefined);
    const failPayload = JSON.parse(
        (failRes?.result as { content: { text: string }[] }).content[0].text,
    );
    assertEquals(failPayload.httpStatus, 200);
    assertEquals(failPayload.persistenceStatus, "failed");
    assertEquals((await mem.list()).length, 1);
    assertEquals(releaseSeen.length, 1);
    assertEquals(releaseSeen[0].method, "DELETE");

    // Second attempt: release hook succeeds (HTTP 200) → row removed from overlay
    deleteStatus = 200;
    const okRes = await releaseHandler.handleMessage({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
            name: "monid_run",
            arguments: {
                endpointId: "heygen#voices/delete",
                pathParams: { voice_id: voiceId },
                queryParams: {},
            },
        },
    });
    const okPayload = JSON.parse(
        (okRes?.result as { content: { text: string }[] }).content[0].text,
    );
    assertEquals(okPayload.persistenceStatus, undefined);
    assertEquals((await mem.list()).length, 0);
});

Deno.test("mcp: serveStdio rejects bad JSON-RPC envelopes and keeps ping responsive during slow runs", async () => {
    const bundle = await testBundle();
    let releaseSlowFetch!: () => void;
    let markFetchStarted!: () => void;
    const slowFetchStarted = new Promise<void>((resolve) => {
        markFetchStarted = resolve;
    });

    const handler = createMcpHandler({
        bundle,
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => {
                markFetchStarted();
                return new Promise<Response>((done) => {
                    releaseSlowFetch = () =>
                        done(
                            new Response(
                                JSON.stringify({ results: [] }),
                                {
                                    status: 200,
                                    headers: {
                                        "content-type": "application/json",
                                    },
                                },
                            ),
                        );
                });
            },
        }),
    });

    const encoder = new TextEncoder();
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const input = new ReadableStream<Uint8Array>({
        start(c) {
            controller = c;
        },
    });
    const written: string[] = [];
    const decoder = new TextDecoder();
    const output = new WritableStream<Uint8Array>({
        write(chunk) {
            written.push(decoder.decode(chunk));
        },
    });

    const serverDone = serveStdio(handler, input, output);

    // 1. Invalid envelope (missing jsonrpc: "2.0" and object id)
    controller.enqueue(
        encoder.encode(
            JSON.stringify({ id: { bad: true }, method: "ping" }) + "\n",
        ),
    );
    // 2. Start a slow monid_run
    controller.enqueue(
        encoder.encode(
            JSON.stringify({
                jsonrpc: "2.0",
                id: "slow-run",
                method: "tools/call",
                params: {
                    name: "monid_run",
                    arguments: {
                        endpointId: "tinyfish#search",
                        queryParams: { query: "monid" },
                    },
                },
            }) + "\n",
        ),
    );

    await slowFetchStarted;

    // 3. Send ping while slow-run is still awaiting fetch
    controller.enqueue(
        encoder.encode(
            JSON.stringify({
                jsonrpc: "2.0",
                id: "ping-during-run",
                method: "ping",
            }) + "\n",
        ),
    );
    // Wait briefly for ping to flush before releasing slow fetch
    await new Promise((r) => setTimeout(r, 20));
    const beforeRelease = written.join("")
        .trim()
        .split("\n")
        .map((l) => JSON.parse(l).id);
    assert(beforeRelease.includes("ping-during-run"));
    assert(!beforeRelease.includes("slow-run"));

    releaseSlowFetch();
    controller.close();
    await serverDone;

    const responses = written.join("")
        .trim()
        .split("\n")
        .map((l) => JSON.parse(l));
    assertEquals(responses[0], {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid Request" },
    });
    assert(responses.some((r) => r.id === "slow-run"));
});
