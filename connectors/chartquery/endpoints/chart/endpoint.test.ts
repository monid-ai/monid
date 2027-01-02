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
    "queryParams": {
        "query":
            '{"type":"bar","data":{"labels":["Q1","Q2"],"datasets":[{"data":[3,5]}]}}',
    },
};

Deno.test("chartquery#v1/chart happy (synthetic): 5 credits; share=true sent; payload rides through", async () => {
    const unit = await testSealedUnit("chartquery#v1/chart");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-chart-ok.json`,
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

Deno.test("chartquery#v1/chart provider error (synthetic 401): data, zero usage", async () => {
    const unit = await testSealedUnit("chartquery#v1/chart");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-chart-unauthorized.json`,
    );
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("chartquery#v1/chart: query required; unknown keys, share and non-4 versions rejected", async () => {
    const unit = await testSealedUnit("chartquery#v1/chart");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-chart-ok.json`,
    );
    const rejected: Record<string, Json>[] = [
        {},
        {
            "query":
                '{"type":"bar","data":{"labels":["Q1","Q2"],"datasets":[{"data":[3,5]}]}}',
            "bogus": 1,
        },
        {
            "query":
                '{"type":"bar","data":{"labels":["Q1","Q2"],"datasets":[{"data":[3,5]}]}}',
            "share": false,
        },
        {
            "query":
                '{"type":"bar","data":{"labels":["Q1","Q2"],"datasets":[{"data":[3,5]}]}}',
            "version": "3",
        },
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
    name: "chartquery#v1/chart live (gated on CHARTQUERY_API_KEY)",
    ignore: liveSkip("chartquery"),
    fn: async () => {
        const unit = await testSealedUnit("chartquery#v1/chart");
        const result = await runEndpoint({ unit, input, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
