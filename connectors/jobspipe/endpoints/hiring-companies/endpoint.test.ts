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
import { sentBody } from "../../test-support.ts";

const ID = "jobspipe#jobs/companies";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        job_title_or: [
            "data engineer",
        ],
        limit: 2,
    },
};

Deno.test(`${ID} happy (synthetic): two companies, one already returned: the 3-credit receipt settles`, async () => {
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
        metadata: {
            next_cursor: null,
        },
        data: [
            {
                key: "1000000000000000001",
                name: "Example Corp 1",
                domain: "example1.com",
                industry: "Software",
                employee_count: 120,
                country: "US",
                jobs: 4,
                last_posted_at: "2026-12-20",
            },
            {
                key: "1000000000000000002",
                name: "Example Corp 2",
                domain: "example2.com",
                industry: "Software",
                employee_count: 120,
                country: "US",
                jobs: 4,
                last_posted_at: "2026-12-20",
            },
        ],
    });
});

Deno.test(`${ID} every company already returned this month: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            metadata: {
                credits_charged: 0,
                companies_already_paid: 2,
            },
            data: [
                {
                    key: "1000000000000000001",
                    name: "Example Corp 1",
                    domain: "example1.com",
                    industry: "Software",
                    employee_count: 120,
                    country: "US",
                    jobs: 4,
                    last_posted_at: "2026-12-20",
                },
                {
                    key: "1000000000000000002",
                    name: "Example Corp 2",
                    domain: "example2.com",
                    industry: "Software",
                    employee_count: 120,
                    country: "US",
                    jobs: 4,
                    last_posted_at: "2026-12-20",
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

Deno.test(`${ID} no receipt: 3 credits per company (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            metadata: {},
            data: [
                {
                    key: "1000000000000000001",
                    name: "Example Corp 1",
                    domain: "example1.com",
                    industry: "Software",
                    employee_count: 120,
                    country: "US",
                    jobs: 4,
                    last_posted_at: "2026-12-20",
                },
                {
                    key: "1000000000000000002",
                    name: "Example Corp 2",
                    domain: "example2.com",
                    industry: "Software",
                    employee_count: 120,
                    country: "US",
                    jobs: 4,
                    last_posted_at: "2026-12-20",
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
            default: 6,
        },
        evidence: {
            RESULT: 2,
        },
    });
});

Deno.test(`${ID} provider error (synthetic 400): relayed as sent, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 400,
        body: {
            error:
                "Invalid search filters: order_by must be jobs, last_posted or employees",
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
        error:
            "Invalid search filters: order_by must be jobs, last_posted or employees",
    });
});

Deno.test(`${ID}: the schema gate — strict body, the vendor's enums`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    order_by: "name",
                },
            },
            {
                body: {
                    parent: "short",
                },
            },
            {
                body: {
                    limit: 0,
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
                order_by: "employees",
                limit: 250,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: limit defaults to 25 companies`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {},
        }),
        {
            credits: {
                default: 75,
            },
            evidence: {
                RESULT: 25,
            },
        },
    );
});

Deno.test(`${ID} estimate: a limit above 100 holds 100 companies`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                limit: 250,
            },
        }),
        {
            credits: {
                default: 300,
            },
            evidence: {
                RESULT: 100,
            },
        },
    );
});

Deno.test(`${ID} wire: a missing limit is sent as 25`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    assertEquals(
        await sentBody(ID, {
            body: {
                job_title_or: [
                    "data engineer",
                ],
            },
        }, fixture.calls[0].res.body),
        {
            job_title_or: [
                "data engineer",
            ],
            limit: 25,
        },
    );
});

Deno.test(`${ID} wire: a limit above 100 is sent as 100`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    assertEquals(
        await sentBody(ID, {
            body: {
                job_title_or: [
                    "data engineer",
                ],
                limit: 500,
            },
        }, fixture.calls[0].res.body),
        {
            job_title_or: [
                "data engineer",
            ],
            limit: 100,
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
                    job_title_or: [
                        "data engineer",
                    ],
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
