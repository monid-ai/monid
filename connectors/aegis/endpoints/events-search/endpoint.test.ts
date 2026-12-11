import { assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "aegis#events/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { body: { location: { countries: ["TR"] }, limit: 2 } };

Deno.test(`${ID} happy (recorded): one request billed, body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals((output.events as unknown[]).length, 2);
    assertEquals(typeof output.next_cursor, "string");
});

Deno.test(`${ID} provider error (recorded): a bad key is a hidden 404, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { query: "anything" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: unknown fields and bad country codes are rejected before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const bad: Json[] = [
        { query: "x", guessed: true },
        { location: { countries: ["TUR"] } },
        { limit: 500 },
    ];
    for (const body of bad) {
        let failed = false;
        try {
            await runEndpoint({
                unit,
                input: { body },
                mode: "replay",
                fixture,
            });
        } catch (err) {
            failed = String(err).includes("INVALID_INPUT");
            if (!failed) console.log(String(err).slice(0, 300));
        }
        assertEquals(failed, true, JSON.stringify(body));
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
        assertEquals(result.usage.evidence, { CALL: 1 });
    },
});
