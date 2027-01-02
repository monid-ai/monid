import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "crawlora#sofascore/live-events";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { queryParams: { "sport": "football" } };

Deno.test(`${ID} happy (recorded): 1 credit, envelope relayed`, async () => {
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
        credits: { default: 1 },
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
        // Nothing in play is a valid empty list.
        assertEquals(Array.isArray(data.events), true);
    },
});
