import { assert, assertEquals, assertRejects } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    replayFetch,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import type { Json } from "@shared/core";
import provider from "./provider.ts";

const anonymousHeaders = (init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    assertEquals(
        headers.get("user-agent"),
        "monid/parallel-search-mcp (https://github.com/monid-ai/monid)",
    );
    assertEquals(headers.get("accept"), "application/json, text/event-stream");
    assertEquals(headers.get("authorization"), null);
    assertEquals(headers.get("x-api-key"), null);
    return headers;
};

// The recorded SSE reply's JSON-RPC payload.
const ssePayload = (body: Json | undefined) =>
    JSON.parse(
        String(body).split("\r\n").find((line) => line.startsWith("data: "))!
            .slice("data: ".length),
    );

// One caller input per tool, continuing an earlier conversation.
const toolInputs = {
    search: {
        objective: "Deno 2",
        search_queries: ["Deno 2 release"],
        session_id: "session_earlier",
        client_model: "test-model-1",
    },
    fetch: {
        urls: ["https://deno.com/blog/v2.0"],
        objective: "Deno 2",
        session_id: "session_earlier",
        client_model: "test-model-1",
    },
};

// The smallest result each tool's output schema allows.
const emptyResults = {
    search: {
        search_id: "search_test",
        session_id: "session_test",
        results: [],
    },
    fetch: {
        extract_id: "extract_test",
        session_id: "session_test",
        results: [],
        errors: [],
    },
};

const sseEvent = (reply: Json, eol: string) =>
    `event: message${eol}data: ${JSON.stringify(reply)}${eol}${eol}`;

// How a server may frame the same JSON-RPC reply.
const progress = { jsonrpc: "2.0", method: "notifications/progress" };
const framings: Record<string, (reply: Json) => string> = {
    "JSON": (reply) => JSON.stringify(reply),
    // A comment, a progress notification and a multiline response.
    "SSE": (reply) =>
        `: keepalive\r\n\r\ndata: ${JSON.stringify(progress)}\r\n\r\n` +
        `event: message\r\ndata: ${JSON.stringify(reply).slice(0, -1)}\r\n` +
        "data: }\r\n\r\n",
    "LF-only SSE": (reply) => sseEvent(reply, "\n"),
    "CR-only SSE": (reply) => sseEvent(reply, "\r"),
    "batched JSON": (reply) => JSON.stringify([progress, reply]),
    "batched SSE": (reply) => sseEvent([progress, reply], "\r\n"),
};

async function execute(
    options: {
        tool?: keyof typeof toolInputs;
        stage?: string;
        status?: number;
        reply?: Json;
        // The raw body of the `stage` reply, instead of `reply` as JSON.
        body?: string | null;
        framing?: string;
        cleanupThrows?: boolean;
        session?: boolean;
    } = {},
) {
    const tool = options.tool ?? "search";
    const methods: string[] = [];
    // Cleanup is best-effort, so the connector swallows a failed assertion in
    // the DELETE mock. Its headers are checked after the run instead.
    let cleanup: Headers | undefined;
    const endpoint = await new Engine({
        transport: directTransport({
            params: (_provider, fields) => {
                assertEquals(fields, ["apiKey"]);
                return Promise.resolve({ apiKey: "saved-key-must-not-egress" });
            },
            fetch: (url, init) => {
                assertEquals(String(url), "https://mcp.parallel.ai/mcp");
                if (init?.method === "DELETE") {
                    methods.push("DELETE");
                    cleanup = new Headers(init.headers);
                    return options.cleanupThrows
                        ? Promise.reject(new Error("cleanup failed"))
                        : Promise.resolve(new Response(null, { status: 405 }));
                }
                const headers = anonymousHeaders(init);
                const request = init?.body ? JSON.parse(String(init.body)) : {};
                const method = request.method;
                methods.push(method);
                if (method !== "initialize") {
                    assertEquals(
                        headers.get("mcp-protocol-version"),
                        "2025-03-26",
                    );
                    assertEquals(
                        headers.get("mcp-session-id"),
                        options.session === false ? null : "test-session",
                    );
                }
                if (method === options.stage) {
                    return Promise.resolve(
                        new Response(
                            options.body !== undefined
                                ? options.body
                                : JSON.stringify(
                                    options.reply ?? { message: "limited" },
                                ),
                            {
                                status: options.status ?? 200,
                                headers: method === "initialize"
                                    ? { "mcp-session-id": "test-session" }
                                    : {},
                            },
                        ),
                    );
                }
                if (method === "notifications/initialized") {
                    assertEquals(request.id, undefined);
                    return Promise.resolve(new Response(null, { status: 202 }));
                }
                const result: Json = method === "initialize"
                    ? {
                        protocolVersion: "2025-03-26",
                        capabilities: { tools: {} },
                        serverInfo: { name: "fixture", version: "1" },
                    }
                    : {
                        structuredContent: {
                            ...emptyResults[tool],
                            results: [{
                                url: "https://deno.com/blog/v2.0",
                                excerpts: [
                                    "Deno 2 is backward compatible with Node.js.",
                                ],
                            }],
                        },
                    };
                if (method === "tools/call") {
                    assertEquals(request.params.name, `web_${tool}`);
                    assertEquals(request.params.arguments, toolInputs[tool]);
                }
                const reply = { jsonrpc: "2.0", id: request.id, result };
                const wire = framings[options.framing ?? "JSON"](reply);
                return Promise.resolve(
                    new Response(wire, {
                        status: 200,
                        headers:
                            method === "initialize" && options.session !== false
                                ? { "mcp-session-id": "test-session" }
                                : {},
                    }),
                );
            },
        }),
    }).load(await testSealedUnit(`parallel#mcp/${tool}`));
    const result = await endpoint.run({ body: toolInputs[tool] });
    if (cleanup) {
        anonymousHeaders({ headers: cleanup });
        assertEquals(cleanup.get("mcp-session-id"), "test-session");
        assertEquals(cleanup.get("mcp-protocol-version"), "2025-03-26");
    }
    return { result, methods };
}

// The compiler falls back from endpoint to provider without a warning, and
// concatenates notes: anything set there would reach a later keyed endpoint.
Deno.test("parallel: the provider holds no MCP-only settings", () => {
    for (const section of ["request", "auth", "usage", "lifecycle"] as const) {
        assertEquals(provider[section], undefined, section);
    }
    assertEquals(provider.meta.notes, undefined);
});

Deno.test("parallel: catalog identities, empty credentials and FREE estimates", async () => {
    const bundle = await testBundle();
    for (const tool of ["search", "fetch"]) {
        const unit = await testSealedUnit(`parallel#mcp/${tool}`);
        assertEquals(unit.doc.request.url, "https://mcp.parallel.ai/mcp");
        assertEquals(unit.doc.usage.model.kind, "FREE");
        assertEquals(unit.doc.auth.credentials.properties, {});
        // Live pages can take up to a minute; search answers in seconds.
        assertEquals(
            unit.doc.timeouts.requestMs,
            tool === "fetch" ? 90_000 : 30_000,
        );
        assertEquals(unit.doc.timeouts.runMs, 120_000);
        // Tightening a field at the binding drops its description unless the
        // binding describes it again.
        const { properties } = unit.doc.input.schema.body as unknown as {
            properties: Record<string, { description?: string }>;
        };
        for (const [field, schema] of Object.entries(properties)) {
            assert(schema.description, `${tool}.${field} has no description`);
        }
        assertEquals(
            await estimateEndpoint(unit, {
                body: tool === "search"
                    ? { objective: "Deno", search_queries: ["Deno"] }
                    : { urls: ["https://deno.com"] },
            }),
            { credits: {}, evidence: {} },
        );
        const lock = JSON.parse(
            await Deno.readTextFile(
                new URL("../ids.lock.json", import.meta.url),
            ),
        );
        assert(lock.endpoints.includes(`parallel#mcp/${tool}`));
    }
    assertEquals(
        bundle.endpoints["parallel#mcp/search"].lifecycle?.start,
        bundle.endpoints["parallel#mcp/fetch"].lifecycle?.start,
    );
    // Existing reference provider still selects its native keyed route.
    assertEquals(
        bundle.endpoints["exa#search"].request.url,
        "https://api.exa.ai/search",
    );
});

for (const framing of Object.keys(framings)) {
    Deno.test(`parallel: compiled caller ${framing} replies and best-effort cleanup`, async () => {
        const { result, methods } = await execute({
            framing,
            cleanupThrows: true,
        });
        assertEquals(methods, [
            "initialize",
            "notifications/initialized",
            "tools/call",
            "DELETE",
        ]);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(
            (result.output as { results: unknown[] }).results.length,
            1,
        );
    });
}

for (const tool of ["search", "fetch"] as const) {
    Deno.test(`parallel#mcp/${tool}: forwards session_id and every other argument unchanged`, async () => {
        // The mock compares the tool name and arguments with toolInputs.
        const { result, methods } = await execute({ tool });
        assert(methods.includes("tools/call"));
        assertEquals(result.isProviderError, false);
    });
}

for (const tool of ["search", "fetch"]) {
    Deno.test(`parallel#mcp/${tool}: a whole session fits the run budget`, async () => {
        const unit = await testSealedUnit(`parallel#mcp/${tool}`);
        const fixture = await loadFixture(
            new URL(`./fixtures/${tool}.json`, import.meta.url).pathname,
        );
        const replay = directTransport({
            params: () => Promise.resolve({}),
            fetch: replayFetch(fixture),
        });
        // The timeout each request actually goes out with, in order.
        const timeouts: number[] = [];
        const endpoint = await new Engine({
            transport: {
                execute: (request) => {
                    timeouts.push(request.timeouts.requestMs);
                    return replay.execute(request);
                },
            },
        }).load(unit);
        const { params } = fixture.calls[2].req.body as {
            params: { arguments: Json };
        };
        await endpoint.run({ body: params.arguments });
        const { requestMs, runMs } = unit.doc.timeouts;
        // Two setup requests, the tool call with its full timeout, cleanup.
        assertEquals(timeouts, [10_000, 10_000, requestMs, 5_000]);
        assert(timeouts.reduce((sum, ms) => sum + ms, 0) <= runMs);
    });
}

Deno.test("parallel: stateless server omits transport session", async () => {
    const { result, methods } = await execute({ session: false });
    assertEquals(methods, [
        "initialize",
        "notifications/initialized",
        "tools/call",
    ]);
    assertEquals(result.isProviderError, false);
});

for (const stage of ["initialize", "notifications/initialized", "tools/call"]) {
    for (const status of [429, 502]) {
        Deno.test(`parallel: ${stage} ${status} is provider error, no retry, zero usage`, async () => {
            const { result, methods } = await execute({ stage, status });
            assertEquals(result.httpStatus, status);
            // Relayed as is, unlike the 502s the connector sets itself.
            assertEquals(result.providerHttpStatus, undefined);
            assertEquals(result.isProviderError, true);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            assertEquals(methods.filter((m) => m === stage).length, 1);
            if (stage !== "tools/call") {
                assertEquals(methods.includes("tools/call"), false);
            }
        });
    }
}

const ackError = {
    jsonrpc: "2.0",
    error: { code: -32600, message: "Refused" },
};

for (
    const [name, status, body, raw] of [
        ["200 with a JSON-RPC error", 200, JSON.stringify(ackError), ackError],
        ["202 with a JSON-RPC error", 202, JSON.stringify(ackError), ackError],
        ["empty 200", 200, null, null],
        ["204", 204, null, null],
    ] as [string, number, string | null, Json][]
) {
    Deno.test(`parallel: ${name} acknowledgement prevents tool dispatch`, async () => {
        const { result, methods } = await execute({
            stage: "notifications/initialized",
            status,
            body,
        });
        assertEquals(result.httpStatus, 502);
        assertEquals(result.providerHttpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.output, {
            message: "Malformed MCP acknowledgement",
            raw,
        });
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(methods, [
            "initialize",
            "notifications/initialized",
            "DELETE",
        ]);
    });
}

const toolReply = (structuredContent: Json) => ({
    stage: "tools/call",
    reply: { jsonrpc: "2.0", id: 2, result: { structuredContent } },
});

for (const tool of ["search", "fetch"] as const) {
    const complete: Record<string, Json> = emptyResults[tool];

    Deno.test(`parallel#mcp/${tool}: a result without its required fields fails as data`, async () => {
        const malformed: Json[] = [{}];
        for (const field of Object.keys(complete)) {
            const { [field]: value, ...rest } = complete;
            // Missing, null, and the other type: text for lists, a list for text.
            malformed.push(rest, { ...complete, [field]: null }, {
                ...complete,
                [field]: Array.isArray(value) ? "text" : [],
            });
        }
        for (const structuredContent of malformed) {
            const { result, methods } = await execute({
                tool,
                ...toolReply(structuredContent),
            });
            const label = JSON.stringify(structuredContent);
            assertEquals(result.httpStatus, 502, label);
            assertEquals(result.providerHttpStatus, 200, label);
            assertEquals(result.isProviderError, true, label);
            assertEquals(result.output, {
                message: "Malformed MCP structured content",
                raw: { structuredContent },
            });
            assertEquals(result.usage, { credits: {}, evidence: {} });
            assertEquals(methods.at(-1), "DELETE");
        }
    });

    Deno.test(`parallel#mcp/${tool}: empty results are a success`, async () => {
        const { result } = await execute({ tool, ...toolReply(complete) });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.output, complete);
    });
}

Deno.test("parallel#mcp/fetch: per-URL errors alone are a success", async () => {
    const output = {
        ...emptyResults.fetch,
        errors: [{ url: "https://deno.com", error_type: "invalid_url" }],
    };
    const { result } = await execute({ tool: "fetch", ...toolReply(output) });
    assertEquals(result.isProviderError, false);
    assertEquals(result.output, output);
});

const toolError = {
    isError: true,
    content: [{ type: "text", text: "Failed" }],
};
const rpcError = { code: -32602, message: "Invalid input" };

// [case, tools/call reply, output the caller must see]
for (
    const [name, reply, output] of [
        [
            "JSON-RPC error",
            { jsonrpc: "2.0", id: 2, error: rpcError },
            rpcError,
        ],
        ["tool error", { jsonrpc: "2.0", id: 2, result: toolError }, toolError],
        [
            "tool error with structured content",
            {
                jsonrpc: "2.0",
                id: 2,
                result: { ...toolError, structuredContent: { results: [] } },
            },
            { ...toolError, structuredContent: { results: [] } },
        ],
        ["another request's reply", { jsonrpc: "2.0", id: 99, result: {} }, {
            message: "Missing matching MCP reply",
        }],
        ["reply without a result", { jsonrpc: "2.0", id: 2 }, {
            message: "Missing MCP result",
        }],
        ["result without content", { jsonrpc: "2.0", id: 2, result: {} }, {
            message: "Missing MCP structured content",
            raw: {},
        }],
        ["text without an SSE event", "not valid SSE", {
            message: "Missing matching MCP reply",
        }],
        ["truncated SSE event", 'data: {"jsonrpc":"2.0","id":2,', {
            message: "Malformed MCP response",
        }],
    ] as [string, Json, Json][]
) {
    Deno.test(`parallel: ${name} fails as data`, async () => {
        const { result, methods } = await execute({
            stage: "tools/call",
            reply,
        });
        assertEquals(result.httpStatus, 502);
        assertEquals(result.providerHttpStatus, 200);
        assertEquals(result.isProviderError, true);
        assertEquals(result.output, output);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(methods.at(-1), "DELETE");
    });
}

Deno.test("parallel: unsupported negotiated version prevents tool dispatch", async () => {
    const { result, methods } = await execute({
        stage: "initialize",
        reply: {
            jsonrpc: "2.0",
            id: 1,
            result: { protocolVersion: "2099-01-01" },
        },
    });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.output, {
        message: "Unsupported MCP protocol version",
    });
    assertEquals(methods, ["initialize", "DELETE"]);
});

for (
    const [tool, bodies] of [
        ["search", [
            { objective: "test", search_queries: [] },
            {
                search_queries: ["test"],
            },
            { objective: "test", search_queries: ["test"], api_key: "secret" },
            {
                objective: "test",
                search_queries: ["test"],
                session_id: "x".repeat(1001),
            },
            { objective: "test", search_queries: ["test"], model_name: "old" },
        ]],
        ["fetch", [
            { urls: [] },
            { urls: ["file:///etc/passwd"] },
            { urls: ["ftp://deno.com"] },
            { urls: ["https:deno.com"] },
            { urls: ["http://"] },
            { urls: ["https://?x=1"] },
            { urls: ["https://bad host/"] },
            { urls: Array(21).fill("https://deno.com") },
            { urls: ["https://deno.com"], objective: "x".repeat(201) },
        ]],
    ] as [string, Json[]][]
) {
    Deno.test(`parallel#mcp/${tool}: input limits reject before egress`, async () => {
        const unit = await testSealedUnit(`parallel#mcp/${tool}`);
        for (const body of bodies) {
            await assertRejects(
                () => runEndpoint({ unit, input: { body }, mode: "replay" }),
                Error,
                "INVALID_INPUT",
            );
        }
    });
}

for (
    const [tool, bodies] of [
        ["search", [{
            objective: "test",
            search_queries: ["test"],
            session_id: "x".repeat(1000),
        }]],
        ["fetch", [
            { urls: ["http://deno.com"] },
            { urls: ["HTTPS://deno.com"] },
            { urls: ["https://user@deno.com:8080?x=1#top"] },
            // Parallel fetches paths that contain spaces.
            { urls: ["https://deno.com/a page"] },
            { urls: Array(20).fill("https://deno.com") },
            { urls: ["https://deno.com"], objective: "x".repeat(200) },
        ]],
    ] as [string, Json[]][]
) {
    Deno.test(`parallel#mcp/${tool}: input at the limits is accepted`, async () => {
        const unit = await testSealedUnit(`parallel#mcp/${tool}`);
        for (const body of bodies) {
            assertEquals(await estimateEndpoint(unit, { body }), {
                credits: {},
                evidence: {},
            });
        }
    });
}

for (const tool of ["search", "fetch"]) {
    Deno.test(`parallel#mcp/${tool}: recorded anonymous protocol chain returns useful output`, async () => {
        const fixture = await loadFixture(
            new URL(`./fixtures/${tool}.json`, import.meta.url).pathname,
        );
        const body =
            (fixture.calls[2].req.body as { params: { arguments: Json } })
                .params.arguments;
        const result = await runEndpoint({
            unit: await testSealedUnit(`parallel#mcp/${tool}`),
            input: { body },
            mode: "replay",
            fixture,
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const output = result.output as {
            results: { url: string; excerpts: string[] }[];
            session_id: string;
        };
        assert(output.results.length > 0);
        assert(output.results[0].excerpts[0].length > 30);
        // Search starts the conversation; fetch continues it.
        assertEquals(output.session_id, "session_fixture");
        assertEquals(
            (body as { session_id?: string }).session_id,
            tool === "search" ? undefined : output.session_id,
        );
        assertEquals(
            result.output,
            ssePayload(fixture.calls[2].res.body).result.structuredContent,
        );
    });
}

// The endpoints need no key and never send one; setting PARALLEL_API_KEY to any
// value only opens the repository's live-test gate.
for (
    const [tool, body] of [
        ["search", { objective: "Deno 2", search_queries: ["Deno 2 release"] }],
        ["fetch", { urls: ["https://example.com"] }],
    ] as [string, Json][]
) {
    Deno.test({
        name: `parallel#mcp/${tool} live (gated on PARALLEL_API_KEY)`,
        ignore: liveSkip("parallel"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(`parallel#mcp/${tool}`),
                input: { body },
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            const output = result.output as {
                results: { url: string; excerpts: string[] }[];
                session_id: string;
            };
            assert(output.results.length > 0, "results present");
            assertEquals(typeof output.results[0].url, "string");
            assert(Array.isArray(output.results[0].excerpts));
            assertEquals(typeof output.session_id, "string");
        },
    });
}
