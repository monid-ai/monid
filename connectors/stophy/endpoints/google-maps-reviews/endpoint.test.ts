import type { Json } from "@shared/core";
import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "stophy#google-maps/reviews";
const INPUT = { "place": "ChIJN1t_tDeuEmsRUsoyG83frY4" };
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): the receipt settles and leaves the output`, async () => {
    const fixture = await loadFixture(`${chains}google-maps-reviews-ok.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: INPUT },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.001 },
        evidence: { RESULT: 1 },
    });
    const { cost_usd: _, ...body } = fixture.calls[0].res.body as Record<
        string,
        Json
    >;
    assertEquals(result.output, body);
});

Deno.test(`${ID} empty list: free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: INPUT },
        mode: "replay",
        fixture: await loadFixture(`${chains}empty.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.evidence, { RESULT: 0 });
    assertEquals(result.usage.credits.default ?? 0, 0);
});

Deno.test(`${ID} recorded 404: free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: INPUT },
        mode: "replay",
        fixture: await loadFixture(`${chains}not-found.json`),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} recorded 401: free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: INPUT },
        mode: "replay",
        fixture: await loadFixture(`${chains}provider-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: strict input`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}google-maps-reviews-ok.json`);
    const bad: Json[] = [{}, { "place": "" }, {
        "place": "a",
        "sort": "oldest",
    }];
    for (const body of bad) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    const near = await runEndpoint({
        unit,
        input: { body: { "place": "a", "sort": "newest", "cursor": "c" } },
        mode: "replay",
        fixture,
    });
    assertEquals(near.isProviderError, false);
});

Deno.test({
    name: `${ID} live (gated on STOPHY_API_KEY)`,
    ignore: liveSkip("stophy"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: INPUT },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const data = (result.output as Record<string, unknown>)
            .data as Record<string, unknown>;
        assert(Array.isArray(data.items));
    },
});
