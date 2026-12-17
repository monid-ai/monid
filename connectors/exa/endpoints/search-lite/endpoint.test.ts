import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "exa#search/lite";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** The body the engine sends to Exa. Replay tests match the request URL
 *  only, so the wire body is asserted against a capturing transport. */
async function sentBody(body: Json): Promise<Record<string, unknown>> {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const response = fixture.calls[0].res;
    const sent: unknown[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_url, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    Response.json(response.body, { status: response.status }),
                );
            },
        }),
    }).load(unit);
    await loaded.run({ body });
    assertEquals(sent.length, 1);
    return sent[0] as Record<string, unknown>;
}

Deno.test(`${ID} identity: a public path of its own over the shared /search wire path`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.id, ID);
    // `type` is pinned by the binding, so it is not caller-facing
    const properties = unit.doc.input.schema.body?.properties as Record<
        string,
        unknown
    >;
    assert(!("type" in properties), "type must not be in the lite schema");
    for (const rejected of ["outputSchema", "systemPrompt", "stream"]) {
        assert(
            !(rejected in properties),
            `${rejected} is rejected by lite and must not be advertised`,
        );
    }
});

Deno.test(`${ID} compiled schema advertises the 10-result limit`, async () => {
    const unit = await testSealedUnit(ID);
    const properties = unit.doc.input.schema.body?.properties as Record<
        string,
        { maximum?: number; description?: string }
    >;
    assertEquals(properties.numResults.maximum, 10);
    assertEquals(
        properties.numResults.description,
        "Number of results (1-10).",
    );
});

Deno.test(`${ID} happy: $0.004 claim equals the fold, receipt consolidated away`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "latest developments in LLMs",
                numResults: 3,
                contents: { highlights: true },
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // recorded live 2026-11-02: exa's costDollars.total ($0.004) and the
    // pinned fold (flat call, nothing above 10) agree — no mismatch rides
    assertEquals(result.usage, {
        credits: { default: 0.004 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("costDollars" in output, false);
    assertEquals((output.results as unknown[]).length, 2);
});

Deno.test(`${ID} provider error: 401 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { query: "anything" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: result bounds and category are enforced`, async () => {
    const unit = await testSealedUnit(ID);
    const invalidBodies: Array<Record<string, string | number>> = [
        { query: "q", numResults: 11 },
        { query: "q", category: "github" },
    ];
    for (const body of invalidBodies) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the passing near-twins: 10 results, Exa's publication category and
    // the older research paper value
    const acceptedBodies: Json[] = [
        { query: "q", numResults: 10 },
        { query: "q", category: "publication" },
        { query: "q", category: "research paper" },
    ];
    for (const body of acceptedBodies) {
        await assertInputAccepted({ unit, input: { body }, mode: "replay" });
    }
});

Deno.test(`${ID} schema gate: unsupported properties are rejected before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const invalidBodies: Json[] = [
        { query: "q", stream: true },
        { query: "q", outputSchema: {} },
        { query: "q", contents: { summary: {} } },
        { query: "q", type: "deep" },
    ];
    for (const body of invalidBodies) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            body: {
                query: "q",
                contents: { text: true, highlights: true },
            },
        },
        mode: "replay",
    });
});

Deno.test(`${ID} wire body: type is pinned to lite`, async () => {
    const body = await sentBody({ query: "q", numResults: 2 });
    assertEquals(body.type, "lite");
    assertEquals(body.query, "q");
});

Deno.test(`${ID} schema gate: Snapshot and HIPAA mode are not offered`, async () => {
    const unit = await testSealedUnit(ID);
    const properties = unit.doc.input.schema.body?.properties as Record<
        string,
        { properties?: Record<string, unknown> }
    >;
    assert(!("compliance" in properties), "compliance must not be advertised");
    assert(
        !("snapshotAsOf" in (properties.contents.properties ?? {})),
        "contents.snapshotAsOf must not be advertised",
    );
    const invalidBodies: Json[] = [
        { query: "q", compliance: "hipaa" },
        { query: "q", compliance: null },
        { query: "q", contents: { snapshotAsOf: "2026-01-15" } },
        { query: "q", contents: { text: true, snapshotAsOf: null } },
    ];
    for (const body of invalidBodies) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the passing near-twin
    await assertInputAccepted({
        unit,
        input: { body: { query: "q", contents: { text: true } } },
        mode: "replay",
    });
});

Deno.test(`${ID} estimate: $0.004 flat for accepted inputs`, async () => {
    const unit = await testSealedUnit(ID);
    for (const numResults of [undefined, 1, 3, 10]) {
        const usage = await estimateEndpoint(unit, {
            body: {
                query: "q",
                ...(numResults === undefined ? {} : { numResults }),
            },
        });
        assertEquals(usage, {
            credits: { default: 0.004 },
            evidence: { CALL: 1 },
        });
    }
});

Deno.test({
    name: `${ID} live (gated on EXA_API_KEY)`,
    ignore: liveSkip("exa"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    query: "deno 2 workspace monorepo guide",
                    numResults: 2,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { CALL: 1 });
        assert(Number.isFinite(result.usage.credits.default));
        assert(result.usage.credits.default >= 0);
        assert(!("costDollars" in (result.output as Record<string, unknown>)));
        assertEquals(result.usage.mismatch, undefined);
    },
});
