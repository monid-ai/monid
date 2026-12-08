import { assert, assertEquals } from "@std/assert";
import { directTransport } from "@monid/connector-engine";
import { testBundle } from "@shared/testing";
import { createMcpHandler, serveStdio } from "./mcp.ts";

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
    const lines = new TextDecoder().decode(
        new Uint8Array(chunks.flatMap((c) => [...c])),
    ).trim().split("\n");
    assertEquals(lines.length, 1);
    assertEquals(JSON.parse(lines[0]), { jsonrpc: "2.0", id: 1, result: {} });
});
