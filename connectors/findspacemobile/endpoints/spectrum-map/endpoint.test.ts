import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "findspacemobile#spectrum-map";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: { country: "BR" },
};

Deno.test(`${ID} happy: a billable spectrum page bills $0.03`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-happy.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.03 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.apiVersion, 1);
    assertEquals(output.resource, "spectrum-map");
    assertEquals(output.billable, true);
    assertEquals(output.resultCount, 1);
    assertEquals((output.holdings as unknown[]).length, 1);
    const holding = (output.holdings as Record<string, Json>[])[0];
    assertEquals(holding.countryIso2, "BR");
    assertEquals(holding.bandName, "S-band");
    assertEquals(output.pageUrl, "https://findspacemobile.com/spectrum");
});

Deno.test(`${ID} empty page: an unbillable page bills zero`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { company: "spacex" } },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-empty.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { RESULT: 0 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.billable, false);
    assertEquals(output.resultCount, 0);
    assertEquals((output.holdings as unknown[]).length, 0);
});

Deno.test(`${ID} provider error: 401 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-unauthorized.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: an unknown query key is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                queryParams: { country: "BR", includeFilings: true },
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                queryParams: { limit: 26 },
            }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { country: "BR", band: "S-band" },
        }),
        { credits: { default: 0.03 }, evidence: { RESULT: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on FINDSPACEMOBILE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("findspacemobile"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { country: "BR", limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.usage.evidence.RESULT, "number");
    },
});
