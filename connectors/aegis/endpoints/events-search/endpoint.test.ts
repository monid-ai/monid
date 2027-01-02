import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "aegis#events/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): one request billed, body passes through whole`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { location: { countries: ["TR"] }, limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error (recorded): a bad key is a hidden 404, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { query: "anything" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: { type: "not_found", message: "Not Found" },
    });
});

Deno.test(`${ID} schema gate: near-valid bodies are INVALID_INPUT, their twins pass`, async () => {
    const unit = await testSealedUnit(ID);
    const bad: Json[] = [
        { query: "x", guessed: true },
        { location: { countries: ["TUR"] } },
        { limit: 500 },
    ];
    for (const body of bad) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                body: { query: "x" },
                queryParams: { x: "1" },
            }),
        Error,
        "INVALID_INPUT",
    );
    const good: Json[] = [
        { query: "x" },
        { location: { countries: ["TR"] } },
        { limit: 100 },
    ];
    for (const body of good) {
        assertEquals(
            await estimateEndpoint(unit, { body }),
            { credits: { default: 1 }, evidence: { CALL: 1 } },
            JSON.stringify(body),
        );
    }
});

Deno.test({
    name: `${ID} live (gated on AEGIS_API_KEY)`,
    ignore: liveSkip("aegis"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { location: { countries: ["TR"] }, limit: 3 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assert(Array.isArray(output.events));
        assert(typeof output.applied_filters === "object");
    },
});
