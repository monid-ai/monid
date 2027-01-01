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

const ID = "vaquill#us/statutes/section/{act_id}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { pathParams: { act_id: "USC_T42_C21_S1983" } };

Deno.test(`${ID} happy: 1 credit for the section`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}section-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // the receipt (2, before Vaquill's 2026-12-17 price cut) is the bill;
    // today's card derives 1
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { call: 1 },
        mismatch: { derived: { default: 1 } },
    });
    // the vendor's receipt is consolidated away, never handed on
    assertEquals(
        "creditsConsumed" in (result.output as Record<string, Json>),
        false,
    );
    const section = (result.output as Record<string, Json>)
        .section as Record<string, Json>;
    assertEquals(section.actId, "USC_T42_C21_S1983");
});

Deno.test(`${ID} provider error: a 401 is data, and bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { act_id: "USC_T42_C21_S1983" } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}unauthorized-section.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { detail: "Invalid or expired API key" });
});

Deno.test(`${ID} schema gate: an act_id shorter than the vendor's minimum is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}section-ok.json`);
    // rejected BEFORE the wire: the fixture is never reached
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { act_id: "ab" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // `include` takes only "body"
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                ...INPUT,
                queryParams: { include: "text" },
            }),
        Error,
        "INVALID_INPUT",
    );
    // the accepted twin, proving the gate is not simply rejecting
    // everything: three characters is accepted, so the gate is a length
    // bound and not a format guess. "abc" is no actId, so the hold quotes
    // the citation lookup on top. Checked through the PURE estimate, so no
    // fixture and no wire call is involved.
    assertEquals(
        await estimateEndpoint(unit, { pathParams: { act_id: "abc" } }),
        { credits: { default: 2 }, evidence: { call: 1, lookup: 1 } },
    );
});

Deno.test(`${ID} include=body: 1 credit on top for the text`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        pathParams: { act_id: "USC_T17_C1_S107" },
        queryParams: { include: "body" },
    };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 2 },
        evidence: { call: 1, body: 1 },
    });
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}section-with-body-ok.json`),
    });
    assertEquals(result.usage, {
        credits: { default: 6 },
        evidence: { call: 1, body: 1 },
        mismatch: { derived: { default: 2 } },
    });
});

Deno.test(`${ID} a citation in place of the actId: 1 credit on top for the lookup`, async () => {
    const unit = await testSealedUnit(ID);
    const input = { pathParams: { act_id: "42 USC 1983" } };
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}section-citation-ok.json`),
    });
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { call: 1, lookup: 1 },
        mismatch: { derived: { default: 2 } },
    });
});

Deno.test({
    name: `${ID} live (gated on VAQUILL_API_KEY)`,
    ignore: liveSkip("vaquill"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { pathParams: { act_id: "USC_T42_C21_S1983" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: the corpus moves, so pin the pool settled
        // rather than a figure
        assertEquals(typeof result.usage.credits.default, "number");
        assert(
            (result.output as Record<string, Json>).section !== undefined,
        );
    },
});
