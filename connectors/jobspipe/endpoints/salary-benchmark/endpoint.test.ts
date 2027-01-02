import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "jobspipe#insights/salary/benchmark";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        title: "data engineer",
        country: "US",
    },
};

Deno.test(`${ID} happy (synthetic): percentiles shown: the 3-credit receipt settles`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {
            default: 3,
        },
        evidence: {
            RESULT: 1,
        },
    });
    assertEquals(result.output, {
        title: "data engineer",
        country: "US",
        suppressed: false,
        sample_size: 300,
        confidence: "high",
        percentiles: {
            p10: 95000,
            p25: 115000,
            p50: 140000,
            p75: 165000,
            p90: 195000,
        },
    });
});

Deno.test(`${ID} a suppressed answer: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            title: "data engineer",
            suppressed: true,
            percentiles: null,
            credits_charged: 0,
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: {
            RESULT: 0,
        },
    });
    assertEquals(result.output, {
        title: "data engineer",
        suppressed: true,
        percentiles: null,
    });
});

Deno.test(`${ID} no receipt: 3 credits when percentiles are shown (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            title: "data engineer",
            country: "US",
            suppressed: false,
            sample_size: 300,
            confidence: "high",
            percentiles: {
                p10: 95000,
                p25: 115000,
                p50: 140000,
                p75: 165000,
                p90: 195000,
            },
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {
            default: 3,
        },
        evidence: {
            RESULT: 1,
        },
    });
});

Deno.test(`${ID} provider error (synthetic 400): relayed as sent, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 400,
        body: {
            error: "send occupation_code or title",
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "send occupation_code or title",
    });
});

Deno.test(`${ID}: the schema gate — occupation_code, title or both; the vendor's ranges`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {},
            },
            {
                body: {
                    country: "US",
                },
            },
            {
                body: {
                    title: "x",
                },
            },
            {
                body: {
                    title: "data engineer",
                    seniority: "junior",
                },
            },
        ]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            body: {
                occupation_code: "2512",
            },
        },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: {
            body: {
                occupation_code: "25",
                title: "cto",
                seniority: "exec",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one answer with percentiles`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                occupation_code: "2512",
            },
        }),
        {
            credits: {
                default: 3,
            },
            evidence: {
                RESULT: 1,
            },
        },
    );
});

Deno.test({
    name: `${ID} live (gated on JOBSPIPE_API_KEY)`,
    ignore: liveSkip("jobspipe"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    title: "data engineer",
                    country: "US",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(
            Object.prototype.toString.call(result.output),
            "[object Object]",
        );
        assertEquals(
            "percentiles" in (result.output as Record<string, unknown>),
            true,
        );
    },
});
