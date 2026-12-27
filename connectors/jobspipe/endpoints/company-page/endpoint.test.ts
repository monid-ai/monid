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

const ID = "jobspipe#jobs/companies/{key}";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    pathParams: {
        key: "1234567890123456789",
    },
};

Deno.test(`${ID} happy (synthetic): a company found: the 3-credit receipt settles`, async () => {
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
        found: true,
        key: "1234567890123456789",
        header: {
            name: "Example Corp",
            domain: "example.com",
            open_jobs: 12,
        },
        trends: {
            postings_30d: 12,
            market_change_pct: 8.5,
        },
        offices: [
            {
                city: "Austin",
                country: "US",
            },
        ],
        metadata: {},
    });
});

Deno.test(`${ID} already returned this month: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            found: true,
            key: "1234567890123456789",
            header: {
                name: "Example Corp",
                domain: "example.com",
                open_jobs: 12,
            },
            trends: {
                postings_30d: 12,
                market_change_pct: 8.5,
            },
            offices: [
                {
                    city: "Austin",
                    country: "US",
                },
            ],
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
    assertEquals(result.output, {
        found: true,
        key: "1234567890123456789",
        header: {
            name: "Example Corp",
            domain: "example.com",
            open_jobs: 12,
        },
        trends: {
            postings_30d: 12,
            market_change_pct: 8.5,
        },
        offices: [
            {
                city: "Austin",
                country: "US",
            },
        ],
        metadata: {},
    });
});

Deno.test(`${ID} no receipt: 3 credits when found (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            found: true,
            key: "1234567890123456789",
            header: {
                name: "Example Corp",
                domain: "example.com",
                open_jobs: 12,
            },
            trends: {
                postings_30d: 12,
                market_change_pct: 8.5,
            },
            offices: [
                {
                    city: "Austin",
                    country: "US",
                },
            ],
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

Deno.test(`${ID}: the schema gate — a company key or a group key, not a domain`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                pathParams: {
                    key: "example.com",
                },
            },
            {
                pathParams: {
                    key: "g-short",
                },
            },
            {
                pathParams: {
                    key: "1234567890123456789",
                },
                queryParams: {
                    section: "header",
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
            pathParams: {
                key: "g-ABCDEFGHIJ0123456789",
            },
            queryParams: {
                sections: "header,trends",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one company page`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: {
                key: "1234567890123456789",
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
