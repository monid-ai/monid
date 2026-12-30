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

const ID = "findspacemobile#satellite-positions";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy: a billable positions page bills $0.02`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: {} },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-happy.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.02 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.apiVersion, 1);
    assertEquals(output.resource, "satellite-positions");
    assertEquals(output.billable, true);
    assertEquals(output.resultCount, 1);
    assertEquals((output.satellites as unknown[]).length, 1);
    const satellite = (output.satellites as Record<string, Json>[])[0];
    assertEquals(satellite.noradId, 61045);
    assertEquals(satellite.name, "SPACEMOBILE-003");
    assertEquals(satellite.title, "BlueBird 3");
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
    assertEquals((output.satellites as unknown[]).length, 0);
});

Deno.test(`${ID} provider error: 401 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: {} },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-unauthorized.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: a bad at or norad_id is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                queryParams: { at: "2026-11-14 12:00:00" },
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                queryParams: { norad_id: "BlueBird" },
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
            queryParams: { at: "2026-11-14T12:00:00Z", norad_id: "61045" },
        }),
        { credits: { default: 0.02 }, evidence: { RESULT: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on FINDSPACEMOBILE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("findspacemobile"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { limit: 2 } },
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
