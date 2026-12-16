import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "vendortrace#v1/discover/count";
const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} (synthetic): a count is free and keeps its answer`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-count.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { site_builder: "wordpress" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // FREE: nothing counted, nothing claimed (the API's zero usd_cost
    // prunes)
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const body = fixture.calls[0].res.body as Record<string, Json>;
    const output = result.output as Record<string, Json>;
    assertEquals(output.total_matches, body.total_matches);
    assertEquals(output.estimated_discover_usd, body.estimated_discover_usd);
    const meta = output.meta as Record<string, Json>;
    assertEquals("balance_usd" in meta, false);
    assertEquals("credits_used" in meta, false);
    // how many companies the filter could not judge stays readable
    assertEquals(meta.excluded_unobserved, 0);
});

Deno.test(`${ID} provider error (synthetic 401): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-unauthorized.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the estimate is zero`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, { queryParams: {} }), {
        credits: {},
        evidence: {},
    });
});

Deno.test(`${ID}: a count takes the discover filters but no paging`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-count.json`);
    for (
        const queryParams of [
            { limit: 10 },
            { offset: 0 },
            { min_evidence: "certain" },
            { has_online_bookings: true },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(queryParams),
        );
    }
    // the correctly spelt filters pass, and so does no filter at all
    const accepted: Record<string, Json>[] = [
        {},
        { min_evidence: "observed", has_online_booking: true },
        { has_live_chat: false },
    ];
    for (const queryParams of accepted) {
        await assertInputAccepted({
            unit,
            input: { queryParams },
            mode: "replay",
            fixture,
        });
    }
});

// Live, gated: runs only with a VendorTrace key in the environment. The
// one live test that can never charge.
Deno.test({
    name: `${ID} live (gated on VENDORTRACE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("vendortrace"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { has_live_chat: true } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(
            typeof (result.output as Record<string, Json>).total_matches,
            "number",
        );
    },
});
