import { assertEquals, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "leadiq#v1/credits";

Deno.test(`${ID} happy (recorded): FREE, the body rides out whole`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error (synthetic 401): data, zero usage, digested`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the provider's fromError: message + string code lifted, raw kept
    assertEquals(result.output, {
        message: "Invalid or missing credentials",
        code: "unauthorized",
        raw: fixture.calls[0].res.body,
    });
});

Deno.test(`${ID} schema gate: takes no input`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const rejected: RunInput[] = [
        { body: { term: "current" } },
        { queryParams: { term: "current" } },
    ];
    for (const input of rejected) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    // the passing near-twin: no input at all
    await assertInputAccepted({ unit, input: {}, mode: "replay", fixture });
});

Deno.test({
    name: `${ID} live (gated on LEADIQ_CREDENTIALS_API_KEY; free)`,
    ignore: liveSkip("leadiq"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: {}, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        // shape, not amounts: the balance and the price list are the
        // account's own
        const output = result.output as Record<string, Json>;
        assertEquals(typeof output.available, "number");
        assertEquals(typeof output.used, "number");
        assertEquals(Array.isArray(output.prices), true);
        for (const price of output.prices as Record<string, Json>[]) {
            assertEquals(typeof price.item, "string");
            assertEquals(typeof price.credits, "number");
            assertEquals(typeof price.per, "string");
        }
    },
});
