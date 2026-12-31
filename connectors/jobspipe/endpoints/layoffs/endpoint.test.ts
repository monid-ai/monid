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

const ID = "jobspipe#layoffs";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    queryParams: {
        state: "CA",
    },
};

Deno.test(`${ID} happy (synthetic): the default page of 25 is sent; the receipt settles`, async () => {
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
            default: 1,
        },
        evidence: {
            RESULT: 1,
        },
    });
    assertEquals(result.output, {
        metadata: {
            next_offset: null,
        },
        data: [
            {
                company: "Example Corp",
                company_key: "1234567890123456789",
                company_domain: "example.com",
                state: "CA",
                city: "San Jose",
                notice_date: "2026-12-01",
                effective_date: "2027-01-31",
                employees: 120,
                kind: "layoff",
            },
        ],
    });
});

Deno.test(`${ID} every notice already returned this month: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            metadata: {
                credits_charged: 0,
                notices_already_paid: 1,
            },
            data: [
                {
                    company: "Example Corp",
                    company_key: "1234567890123456789",
                    company_domain: "example.com",
                    state: "CA",
                    city: "San Jose",
                    notice_date: "2026-12-01",
                    effective_date: "2027-01-31",
                    employees: 120,
                    kind: "layoff",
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
        credits: {},
        evidence: {
            RESULT: 0,
        },
    });
});

Deno.test(`${ID} no receipt: 1 credit per notice (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            data: [
                {
                    company: "Example Corp",
                    company_key: "1234567890123456789",
                    company_domain: "example.com",
                    state: "CA",
                    city: "San Jose",
                    notice_date: "2026-12-01",
                    effective_date: "2027-01-31",
                    employees: 120,
                    kind: "layoff",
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
            default: 1,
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
            error: "state must be two-letter codes",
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
        error: "state must be two-letter codes",
    });
});

Deno.test(`${ID}: the schema gate — two-letter states, limit 1 to 100`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                queryParams: {
                    state: "California",
                },
            },
            {
                queryParams: {
                    limit: 101,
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
            queryParams: {
                state: "CA,NY",
                limit: 100,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: limit defaults to 25 notices`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: {},
        }),
        {
            credits: {
                default: 25,
            },
            evidence: {
                RESULT: 25,
            },
        },
    );
});

Deno.test(`${ID} estimate: the caller's limit`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: {
                limit: 100,
            },
        }),
        {
            credits: {
                default: 100,
            },
            evidence: {
                RESULT: 100,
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
                queryParams: {
                    state: "CA",
                    limit: 1,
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
            "data" in (result.output as Record<string, unknown>),
            true,
        );
    },
});
