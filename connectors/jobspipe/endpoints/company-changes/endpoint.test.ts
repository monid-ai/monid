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

const ID = "jobspipe#jobs/companies/{key}/changes";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    pathParams: {
        key: "1234567890123456789",
    },
    queryParams: {
        since: "2026-12-01",
    },
};

Deno.test(`${ID} happy (synthetic): the 3-credit receipt settles`, async () => {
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
        key: "1234567890123456789",
        since: "2026-12-01",
        opened: [
            {
                title: "Data Engineer",
                count: 2,
            },
        ],
        closed: [],
        new_technologies: [
            "postgresql",
        ],
        summary: "2 roles opened since 2026-12-01.",
        metadata: {},
    });
});

Deno.test(`${ID} already returned this month: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            key: "1234567890123456789",
            since: "2026-12-01",
            opened: [
                {
                    title: "Data Engineer",
                    count: 2,
                },
            ],
            closed: [],
            new_technologies: [
                "postgresql",
            ],
            summary: "2 roles opened since 2026-12-01.",
            metadata: {
                credits_charged: 0,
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
        credits: {},
        evidence: {
            RESULT: 0,
        },
    });
});

Deno.test(`${ID} provider error (synthetic 404): relayed as sent, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 404,
        body: {
            error: "not_found",
            message: "No company matched that key.",
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "not_found",
        message: "No company matched that key.",
    });
});

Deno.test(`${ID}: the schema gate — since is a YYYY-MM-DD date`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                pathParams: {
                    key: "1234567890123456789",
                },
                queryParams: {
                    since: "2026-12",
                },
            },
            {
                pathParams: {
                    key: "1234567890123456789",
                },
                queryParams: {},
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
            pathParams: {
                key: "1234567890123456789",
            },
            queryParams: {
                since: "2026-01-31",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one company`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: {
                key: "1234567890123456789",
            },
            queryParams: {
                since: "2026-12-01",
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
        const result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        // a placeholder key may match no company: then a 404 at zero usage
        if (result.isProviderError) {
            assertEquals(result.usage, { credits: {}, evidence: {} });
        } else {
            assertEquals(
                Object.prototype.toString.call(result.output),
                "[object Object]",
            );
        }
    },
});
