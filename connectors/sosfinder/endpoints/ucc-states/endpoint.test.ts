import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "sosfinder#ucc/states";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded 2026-12-08): free`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error (synthetic 503): zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture: Fixture = {
        name: "synthetic-provider-error",
        description: "SYNTHETIC — the path is exempt from SOSfinder's key " +
            "middleware, so the only non-2xx is the host failing: 503 {error}.",
        calls: [{
            req: { method: "GET", url: "https://api.sosfinder.com/ucc/states" },
            res: { status: 503, body: { error: "Service unavailable" } },
        }],
    };
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 503);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "Service unavailable",
    );
});

Deno.test(`${ID}: the schema gate — no inputs at all`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    // the happy replay above, with input {}, is the passing near-twin
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { unexpected: true } as unknown as Record<string, Json>,
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on SOSFINDER_API_KEY)`,
    ignore: liveSkip("sosfinder"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: {}, mode: "live" });
        assertEquals(result.isProviderError, false);
        const output = result.output as { count: number; states: unknown[] };
        assertEquals(output.states.length, output.count);
    },
});
