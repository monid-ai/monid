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

const ID =
    "tickerlayer#v1/commodities/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const HAPPY = `${FIXTURES}synthetic-commodities-bars.json`;
const INPUT = {
    "pathParams": {
        "symbol": "XAUUSD",
        "multiplier": "1",
        "timespan": "day",
        "from": "2026-12-21",
        "to": "2026-12-29",
    },
    "queryParams": { "limit": 2, "sort": "desc" },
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
        credits: { default: 0.03 },
        evidence: { call: 1, limit_over_100: 0, limit_over_500: 0 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the price follows limit, and the estimate equals the bill`, async () => {
    const unit = await testSealedUnit(ID);
    // query, dollars, over 100, over 500. No limit means the gateway's default, 500.
    const steps: [Record<string, number>, number, number, number][] = [
        [{ limit: 100 }, 0.03, 0, 0],
        [{ limit: 101 }, 0.05, 1, 0],
        [{ limit: 500 }, 0.05, 1, 0],
        [{}, 0.05, 1, 0],
        [{ limit: 501 }, 0.10, 1, 1],
        [{ limit: 1000 }, 0.10, 1, 1],
    ];
    for (const [queryParams, dollars, over100, over500] of steps) {
        const input = { pathParams: INPUT.pathParams, queryParams };
        const limit = queryParams.limit ?? 500;
        const expected = {
            credits: { default: dollars },
            evidence: {
                call: 1,
                limit_over_100: over100,
                limit_over_500: over500,
            },
        };
        const fixture = await loadFixture(HAPPY);
        const url = new URL(fixture.calls[0].req.url);
        url.search = `?limit=${limit}`;
        fixture.calls[0].req.url = url.href;
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.usage, expected, `bill at ${limit}`);
        assertEquals(
            await estimateEndpoint(unit, input),
            expected,
            `estimate at ${limit}`,
        );
    }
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

Deno.test(`${ID}: the gate refuses a page over 1000 bars and a day-first date`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(HAPPY);
    for (
        const input of [{
            "pathParams": {
                "symbol": "XAUUSD",
                "multiplier": "1",
                "timespan": "day",
                "from": "2026-12-21",
                "to": "2026-12-29",
            },
            "queryParams": { "limit": 1001 },
        }, {
            "pathParams": {
                "symbol": "XAUUSD",
                "multiplier": "1",
                "timespan": "day",
                "from": "21-12-2026",
                "to": "2026-12-29",
            },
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
        input: {
            "pathParams": {
                "symbol": "XAUUSD",
                "multiplier": "1",
                "timespan": "day",
                "from": "2026-12-21",
                "to": "2026-12-29",
            },
            "queryParams": { "limit": 1000 },
        },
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
