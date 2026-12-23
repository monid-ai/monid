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

const ID = "vaquill#us/dockets/{docket_id}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { "pathParams": { "docket_id": "USDKT_A88870EFFDBBD5C3E802" } };

Deno.test(`${ID} happy`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-docket-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        "credits": { "default": 2 },
        "evidence": { "RESULT": 1 },
        "mismatch": { "derived": { "default": 1 } },
    });
    // the whole recorded answer comes back, minus the vendor's receipt
    const recorded = (await loadFixture(`${FIXTURES}cl-docket-ok.json`))
        .calls[0].res.body as Record<string, Json>;
    const { creditsConsumed: _, ...expected } = recorded;
    assertEquals(result.output, expected);
});

Deno.test(`${ID} provider error: a 401 bills nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-docket-unauthorized.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: bad input is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}cl-docket-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    "pathParams": { "docket_id": "USDKT_A88870EFFDBBD5C3E80G" },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // an option the connector does not offer is refused, never forwarded
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                "pathParams": { "docket_id": "USDKT_A88870EFFDBBD5C3E802" },
                "queryParams": { "include_stats_x": "1" },
            }),
        Error,
        "INVALID_INPUT",
    );
    // the accepted twin
    await estimateEndpoint(unit, {
        "pathParams": { "docket_id": "USDKT_A88870EFFDBBD5C3E802" },
    });
});

Deno.test({
    name: `${ID} live (gated on VAQUILL_API_KEY)`,
    ignore: liveSkip("vaquill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const out = result.output as Record<string, Json>;
        // a record, not null or a list, carrying its own id
        const record = out.docket;
        assert(
            record !== null && typeof record === "object" &&
                !Array.isArray(record),
        );
        assertEquals(typeof record.docketId, "string");
    },
});
