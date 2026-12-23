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

const ID = "vaquill#us/judges/{judge_id}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { "pathParams": { "judge_id": "USJDG_3BAB374AFEC35377BAA5" } };

Deno.test(`${ID} happy`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-judge-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        "credits": { "default": 2 },
        "evidence": { "judge": 1 },
        "mismatch": { "derived": { "default": 1 } },
    });
    // the whole recorded answer comes back, minus the vendor's receipt
    const recorded = (await loadFixture(`${FIXTURES}cl-judge-ok.json`))
        .calls[0].res.body as Record<string, Json>;
    const { creditsConsumed: _, ...expected } = recorded;
    assertEquals(result.output, expected);
});

Deno.test(`${ID} provider error: a 401 bills nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-judge-unauthorized.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: bad input is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}cl-judge-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    "pathParams": { "judge_id": "USJDG_3BAB374AFEC35377BAAG" },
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
                "pathParams": { "judge_id": "USJDG_3BAB374AFEC35377BAA5" },
                "queryParams": { "include": "disclosures" },
            }),
        Error,
        "INVALID_INPUT",
    );
    // the accepted twin
    await estimateEndpoint(unit, {
        "pathParams": { "judge_id": "USJDG_3BAB374AFEC35377BAA5" },
        "queryParams": { "include": "stats" },
    });
});

Deno.test(`${ID} include=stats: 2 credits on top, and none when the counts time out`, async () => {
    const unit = await testSealedUnit(ID);
    const input = { ...INPUT, "queryParams": { "include": "stats" } };
    assertEquals((await estimateEndpoint(unit, input)).credits, {
        "default": 3,
    });
    const answered = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-judge-stats-ok.json`),
    });
    assertEquals(answered.usage, {
        "credits": { "default": 4 },
        "evidence": { "judge": 1, "stats": 1 },
        "mismatch": { "derived": { "default": 3 } },
    });
    // the same answer with the counts timed out: the stats line drops
    const fixture = await loadFixture(`${FIXTURES}cl-judge-stats-ok.json`);
    const body = fixture.calls[0].res.body as Record<string, Json>;
    (body.judge as Record<string, Json>).stats = null;
    const timedOut = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture,
    });
    assertEquals(timedOut.usage.evidence, { "judge": 1 });
    assertEquals(timedOut.usage.mismatch?.derived, { "default": 1 });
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
        const record = out.judge;
        assert(
            record !== null && typeof record === "object" &&
                !Array.isArray(record),
        );
        assertEquals(typeof record.judgeId, "string");
    },
});
