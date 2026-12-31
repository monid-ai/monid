import { assert, assertEquals } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    replayFetch,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

const tools = [
    "saero_statistics",
    "saero_top_positions",
    "saero_position",
    "saero_top_owners",
    "metric_summary",
    "metric_top_lps",
    "metric_address",
    "metric_pool",
    "perpcity_summary",
    "perpcity_daily",
    "perpcity_markets",
] as const;

/** The input each endpoint's fixture was recorded with. */
const inputs: Record<string, Json> = {
    saero_statistics: {},
    saero_top_positions: { limit: 2 },
    saero_position: { id: 11935, detail: true },
    saero_top_owners: { limit: 2 },
    metric_summary: {},
    metric_top_lps: { limit: 2 },
    metric_address: { address: "0x06a75ec1fd73c61569b43308759068e4f7785462" },
    metric_pool: { pool: "0x958bab08945eb575b08c3073e52fd430dac3b0fc" },
    perpcity_summary: {},
    perpcity_daily: { limit: 2 },
    perpcity_markets: { limit: 2 },
};

Deno.test("widulex: catalog identities, empty credentials, flat $0.02, shared lifecycle", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("widulex#")
    ).sort();
    assertEquals(ids, tools.map((tool) => `widulex#mcp/${tool}`).sort());

    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.method, "POST");
        assertEquals(doc.request.url, "https://mcp.widulex.xyz/mcp");
        assertEquals(doc.usage.model.kind, "PER_CALL");
        assertEquals(doc.auth.credentials.properties, {});
        assertEquals(doc.lifecycle?.start, first.lifecycle?.start);
        // Every compiled body property carries a description (describe
        // before .optional(), so the binding's .unwrap() keeps it).
        const { properties } = doc.input.schema.body as unknown as {
            properties: Record<string, { description?: string }>;
        };
        for (const [field, schema] of Object.entries(properties)) {
            assert(schema.description, `${id}.${field} has no description`);
        }
    }
    // Provenance: one flat rate card for every endpoint.
    for (const tool of tools) {
        const unit = await testSealedUnit(`widulex#mcp/${tool}`);
        const estimate = await estimateEndpoint(unit, {
            body: inputs[tool],
        });
        assertEquals(estimate, {
            credits: { default: 0.02 },
            evidence: { CALL: 1 },
        });
    }
    const lock = JSON.parse(
        await Deno.readTextFile(
            new URL("../ids.lock.json", import.meta.url),
        ),
    );
    for (const tool of tools) {
        assert(lock.endpoints.includes(`widulex#mcp/${tool}`));
    }
});

Deno.test("widulex: outbound JSON-RPC body matches each fixture request", async () => {
    for (const tool of tools) {
        const unit = await testSealedUnit(`widulex#mcp/${tool}`);
        const fixture = await loadFixture(`${fixturesDir}${tool}.json`);
        const captured: Json[] = [];
        const replay = replayFetch(fixture, {
            "request.url": unit.doc.request.url,
        });
        const endpoint = await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({}),
                fetch: (input, init) => {
                    captured.push(JSON.parse(String(init?.body)));
                    return replay(input, init);
                },
            }),
        }).load(unit);
        const result = await endpoint.run({ body: inputs[tool] });
        assertEquals(result.isProviderError, false, tool);
        assertEquals(captured.length, 1, tool);
        assertEquals(captured[0], fixture.calls[0].req.body, tool);
    }
});

Deno.test("widulex: a JSON-RPC error envelope is zero-billed", async () => {
    const unit = await testSealedUnit("widulex#mcp/saero_position");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-rpc-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { id: 1 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { message: string; raw: Json };
    assertEquals(output.message, "MCP error");
    assertEquals((output.raw as { code: number }).code, -32602);
});
