import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { SESSION_ID, ZERO_USAGE } from "../../test-support.ts";

const ID = "tilion#regions";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-07): the region list, free`, async () => {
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
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} a 401 on Monid's key (captured 2026-12-08) answers the neutral provider_unavailable, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}invalid-key.json`);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, ZERO_USAGE);
    // the refused key is Monid's, not the buyer's: "Invalid API key" stays out
    assertEquals(result.output, {
        error: "provider_unavailable",
        message:
            "The browser provider is temporarily unavailable. Try again later.",
        retryable: true,
    });
});

Deno.test(`${ID}: the schema gate refuses an unknown query parameter before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { queryParams: { unexpected: true } },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID}: an empty queryParams object passes the gate`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: {} },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
});

Deno.test({
    name: `${ID} live (gated on TILION_API_KEY)`,
    ignore: liveSkip("tilion"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {},
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const regions = result.output as Record<string, unknown>[];
        assert(Array.isArray(regions) && regions.length > 0);
        assertEquals(typeof regions[0].code, "string");
    },
});
