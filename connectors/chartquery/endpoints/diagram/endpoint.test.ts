import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const input = {
    "queryParams": { "type": "mermaid", "query": "graph TD; A-->B" },
};

Deno.test("chartquery#v1/diagram happy (synthetic): 5 credits; share=true sent; payload rides through", async () => {
    const unit = await testSealedUnit("chartquery#v1/diagram");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-diagram-ok.json`,
    );
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("chartquery#v1/diagram provider error (synthetic 401): data, zero usage", async () => {
    const unit = await testSealedUnit("chartquery#v1/diagram");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-diagram-unauthorized.json`,
    );
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("chartquery#v1/diagram: query required; unknown keys and share rejected", async () => {
    const unit = await testSealedUnit("chartquery#v1/diagram");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-diagram-ok.json`,
    );
    const rejected: Record<string, Json>[] = [
        {},
        { "type": "mermaid", "query": "graph TD; A-->B", "bogus": 1 },
        { "type": "mermaid", "query": "graph TD; A-->B", "share": false },
    ];
    for (const params of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: params },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(params),
        );
    }
});

Deno.test({
    name: "chartquery#v1/diagram live (gated on CHARTQUERY_API_KEY)",
    ignore: liveSkip("chartquery"),
    fn: async () => {
        const unit = await testSealedUnit("chartquery#v1/diagram");
        const result = await runEndpoint({ unit, input, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
