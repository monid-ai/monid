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

const ID = "crawlora#stockx/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: { "category": "sneakers", "query": "jordan 5", "limit": 1 },
};

Deno.test(`${ID} happy (recorded): 2 credits, envelope relayed`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}ok.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: a refused key (recorded 401) is a provider error and free`, async () => {
    const unit = await testSealedUnit(ID);
    const ok = await loadFixture(`${fixturesDir}ok.json`);
    const refused = await loadFixture(
        `${fixturesDir}../../../fixtures/invalid-key.json`,
    );
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: {
            ...ok,
            calls: [{ req: ok.calls[0].req, res: refused.calls[0].res }],
        },
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: an unknown parameter is refused before the call`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    queryParams: { ...INPUT.queryParams, not_a_param: "x" },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID}: brand and gender take comma-separated lists`, async () => {
    const unit = await testSealedUnit(ID);
    const accepted: Record<string, Json>[] = [{
        category: "sneakers",
        gender: "men",
    }, {
        category: "sneakers",
        gender: "Men, kids",
    }, { category: "sneakers", brand: "jordan,new-balance" }];
    for (const queryParams of accepted) {
        await estimateEndpoint(unit, { queryParams });
    }
    const refused: Record<string, Json>[] = [{
        category: "sneakers",
        gender: "adult",
    }, {
        category: "sneakers",
        gender: "men,adult",
    }, { category: "sneakers", brand: "new balance" }];
    for (const queryParams of refused) {
        await assertRejects(
            () => estimateEndpoint(unit, { queryParams }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on CRAWLORA_API_KEY)`,
    ignore: liveSkip("crawlora"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        const data = (result.output as Record<string, Json>).data as Record<
            string,
            Json
        >;
        assertEquals((data.products as Json[]).length > 0, true);
    },
});
