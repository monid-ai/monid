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

const ID = "aegis#events/stats";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): one request billed, body passes through whole`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { group_by: "country" } },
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
        input: { body: { group_by: "country" } },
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

Deno.test(`${ID} schema gate: an unknown group_by is INVALID_INPUT, its twin passes`, async () => {
    const unit = await testSealedUnit(ID);
    for (const body of [{ group_by: "year" }, {}] as Json[]) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    assertEquals(
        await estimateEndpoint(unit, { body: { group_by: "country" } }),
        { credits: { default: 1 }, evidence: { CALL: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on AEGIS_API_KEY)`,
    ignore: liveSkip("aegis"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { group_by: "month" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assertEquals(output.group_by, "month");
        assert(Array.isArray(output.buckets));
        assertEquals(typeof output.total, "number");
    },
});
