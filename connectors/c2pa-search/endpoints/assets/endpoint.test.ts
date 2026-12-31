import { assert, assertEquals, assertRejects } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import type { RunInput } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
    replayFetch,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const endpoint = "c2pa-search#api/assets";

async function replay(input: RunInput, fixture: Fixture) {
    const unit = await testSealedUnit(endpoint);
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({}),
            fetch: replayFetch(fixture, {
                "request.url": unit.doc.request.url,
            }),
        }),
    });
    return await (await engine.load(unit)).run(input);
}

Deno.test("C2PA Search preserves a filtered page and its cursor", async () => {
    const output = {
        assets: [{
            id: 1,
            url: "https://example.org/test.jpg",
            source_url: "https://example.org/source",
            signer: null,
            claim_generator: "Example editor",
            classification: "trusted_edit",
            public_category: "edited",
            trust_status: "trusted",
            validation_status: "validated",
            platform_claim_source: null,
        }],
        filters: { q: "Example editor", category: "edited" },
        limit: 1,
        limit_clamped: false,
        methodology_version: "test-methodology",
        next_cursor: "opaque-cursor",
    };
    const result = await replay(
        {
            queryParams: { q: "Example editor", category: "edited", limit: 1 },
        },
        {
            name: "synthetic-filtered-page",
            description:
                "A paged public response with native provenance fields.",
            calls: [{
                req: {
                    method: "GET",
                    url: "{{request.url}}?q=Example+editor&category=edited&limit=1",
                },
                res: { status: 200, body: output },
            }],
        },
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, output);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("C2PA Search preserves the invalid-cursor response", async () => {
    const result = await replay(
        { queryParams: { cursor: "invalid-cursor", limit: 1 } },
        {
            name: "synthetic-invalid-cursor",
            description: "The source rejects a malformed pagination cursor.",
            calls: [{
                req: {
                    method: "GET",
                    url: "{{request.url}}?cursor=invalid-cursor&limit=1",
                },
                res: { status: 400, body: { error: "invalid_cursor" } },
            }],
        },
    );
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.output, { error: "invalid_cursor" });
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("C2PA Search validates the public category before calling the API", async () => {
    const unit = await testSealedUnit(endpoint);
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                queryParams: { category: "unsupported", limit: 1 },
            }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { category: "edited", limit: 1 },
        }),
        { credits: {}, evidence: {} },
    );
});

Deno.test({
    name: "C2PA Search live GET supports filters and stable pagination",
    ignore: Deno.env.get("MONID_C2PA_SEARCH_LIVE") !== "1",
    fn: async () => {
        const unit = await testSealedUnit(endpoint);
        const queryParams = { q: "Proofmode", limit: 1 };
        const first = await runEndpoint({
            unit,
            input: { queryParams },
            mode: "live",
        });
        assertEquals(first.httpStatus, 200);
        assertEquals(first.usage, { credits: {}, evidence: {} });
        const page = first.output as {
            assets: { id: number }[];
            filters: { q: string };
            next_cursor: string | null;
        };
        assertEquals(page.filters.q, "Proofmode");
        assertEquals(page.assets.length, 1);
        assert(typeof page.next_cursor === "string");

        const next = await runEndpoint({
            unit,
            input: {
                queryParams: { ...queryParams, cursor: page.next_cursor },
            },
            mode: "live",
        });
        assertEquals(next.httpStatus, 200);
        const nextPage = next.output as { assets: { id: number }[] };
        assertEquals(nextPage.assets.length, 1);
        assert(nextPage.assets[0].id !== page.assets[0].id);
    },
});
