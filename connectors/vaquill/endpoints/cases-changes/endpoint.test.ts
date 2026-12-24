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

const ID = "vaquill#us/cases/changes";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = {
    "queryParams": { "since": "2026-12-01T00:00:00Z", "limit": 2 },
};

Deno.test(`${ID} happy`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-cases-changes-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        "credits": { "default": 1 },
        "evidence": { "RESULT": 1 },
    });
    // the whole recorded answer comes back, minus the vendor's receipt
    const recorded = (await loadFixture(`${FIXTURES}cl-cases-changes-ok.json`))
        .calls[0].res.body as Record<string, Json>;
    const { creditsConsumed: _, ...expected } = recorded;
    assertEquals(result.output, expected);
});

Deno.test(`${ID} provider error: a 401 bills nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}cl-cases-changes-unauthorized.json`,
        ),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: bad input is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}cl-cases-changes-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { "queryParams": {} },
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
                "queryParams": {
                    "since": "2026-12-01T00:00:00Z",
                    "limit": 2,
                    "include_stats_x": "1",
                },
            }),
        Error,
        "INVALID_INPUT",
    );
    // a moment the calendar or the clock lacks is refused, and its
    // accepted twin goes through
    for (
        const [bad, good] of [
            ["2026-02-30T00:00:00Z", "2026-02-28T00:00:00Z"],
            ["2026-02-29T00:00:00Z", "2028-02-29T00:00:00Z"],
            ["2026-12-01T25:00:00Z", "2026-12-01T23:59:59Z"],
            ["2026-12-01T00:60:00Z", "2026-12-01T00:59:00Z"],
            ["2026-12-01T00:00:00+99:99", "2026-12-01T00:00:00+05:30"],
            ["2026-12-01", "2026-12-01T00:00"],
        ]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, { "queryParams": { "since": bad } }),
            Error,
            "INVALID_INPUT",
            bad,
        );
        await estimateEndpoint(unit, { "queryParams": { "since": good } });
    }
    // a stamp with no time zone is accepted: Vaquill reads it as UTC
    await estimateEndpoint(unit, {
        "queryParams": { "since": "2026-12-01T00:00:00" },
    });
});

Deno.test(`${ID} empty: Vaquill charged it, so its receipt is the bill`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { "queryParams": { "since": "2027-06-01T00:00:00Z" } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-cases-changes-empty-ok.json`),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        "credits": { "default": 1 },
        "evidence": { "RESULT": 1 },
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
        assert(Array.isArray(out.results));
    },
});
