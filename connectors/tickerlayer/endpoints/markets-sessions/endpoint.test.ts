import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "tickerlayer#v1/markets/sessions";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const HAPPY = `${FIXTURES}synthetic-markets-sessions.json`;
const INPUT = {
    "queryParams": {
        "asset": "stocks",
        "symbol": "US:KO",
        "date": "2026-12-30",
    },
};

Deno.test(`${ID} happy (synthetic): billed once, body untouched`, async () => {
    const fixture = await loadFixture(HAPPY);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} unpaid (recorded): a named 402 at zero usage`, async () => {
    const fixture = await loadFixture(`${FIXTURES}payment-required.json`);
    // the shared chain binds the path only; the query string is this endpoint's
    fixture.calls[0].req.url = (await loadFixture(HAPPY)).calls[0].req.url;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).code,
        "payment_required",
    );
});

Deno.test(`${ID}: the gate refuses a day-first date`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(HAPPY);
    for (
        const input of [{
            "queryParams": { "market": "US", "date": "04-01-2027" },
        }]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: { "queryParams": { "market": "US", "date": "2027-01-04" } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    // There is no key: any value in TICKERLAYER_API_KEY opens the live tests.
    // They pay nothing, so the vendor's answer is the 402.
    name: `${ID} live, unpaid (gated on TICKERLAYER_API_KEY)`,
    ignore: liveSkip("tickerlayer"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "live",
        });
        assertEquals(result.httpStatus, 402);
        assertEquals(
            (result.output as Record<string, Json>).code,
            "payment_required",
        );
    },
});
