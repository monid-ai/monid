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

const ID = "findspacemobile#regulatory-profile";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: { company: "ast", system: "BlueBird" },
};

Deno.test(`${ID} happy: a regulatory profile bills the flat $0.05`, async () => {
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
        credits: { default: 0.05 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.company, "ast");
    assertEquals(output.system, "BlueBird");
    assertEquals(output.matched, true);
    assertEquals(Array.isArray(output.fccFilings), true);
    assertEquals(Array.isArray(output.ituFilings), true);
    assertEquals(Array.isArray(output.countryApprovals), true);
    assertEquals(Array.isArray(output.spectrumHoldings), true);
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
                queryParams: {
                    company: "ast",
                    includeSatellites: true,
                },
            }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { company: "ast" },
        }),
        { credits: { default: 0.05 }, evidence: { CALL: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on FINDSPACEMOBILE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("findspacemobile"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { company: "ast" } },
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
