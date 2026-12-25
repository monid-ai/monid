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

const ID = "jobspipe#jobs/agentic-search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        query: "senior backend engineer in Berlin, hybrid ok",
        limit: 2,
    },
};

Deno.test(`${ID} happy (synthetic): postings returned: the 20-credit receipt settles`, async () => {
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
            default: 20,
        },
        evidence: {
            RESULT: 1,
        },
    });
    assertEquals(result.output, {
        metadata: {
            next_cursor: null,
            agentic: {
                intent: "backend engineer, Berlin",
                rounds: 1,
                candidates: 9,
                dropped: 7,
                passed: 2,
            },
        },
        data: [
            {
                id: "jp-0001",
                job_title: "Data Engineer",
                url: "https://jobs.example.com/postings/1",
                date_posted: "2026-12-20",
                company: "Example Corp",
                company_domain: "example.com",
                location: "Austin, TX, United States",
                remote: false,
                status: "active",
            },
            {
                id: "jp-0002",
                job_title: "Backend Engineer",
                url: "https://jobs.example.com/postings/2",
                date_posted: "2026-12-20",
                company: "Example Corp",
                company_domain: "example.com",
                location: "Austin, TX, United States",
                remote: false,
                status: "active",
            },
        ],
    });
});

Deno.test(`${ID} no posting passed: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            metadata: {
                credits_charged: 0,
            },
            data: [],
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

Deno.test(`${ID} no receipt: 20 credits when data holds a posting (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            metadata: {
                next_cursor: null,
            },
            data: [
                {
                    id: "jp-0001",
                    job_title: "Data Engineer",
                    url: "https://jobs.example.com/postings/1",
                    date_posted: "2026-12-20",
                    company: "Example Corp",
                    company_domain: "example.com",
                    location: "Austin, TX, United States",
                    remote: false,
                    status: "active",
                },
                {
                    id: "jp-0002",
                    job_title: "Backend Engineer",
                    url: "https://jobs.example.com/postings/2",
                    date_posted: "2026-12-20",
                    company: "Example Corp",
                    company_domain: "example.com",
                    location: "Austin, TX, United States",
                    remote: false,
                    status: "active",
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
            default: 20,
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
            error: "query must be at least 2 characters",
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
        error: "query must be at least 2 characters",
    });
});

Deno.test(`${ID}: the schema gate — query 2 to 500 characters, filters typed, limit 1 to 25`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    query: "x",
                },
            },
            {
                body: {
                    query: "data engineer",
                    limit: 26,
                },
            },
            {
                body: {
                    query: "data engineer",
                    filters: {
                        limit: 5,
                    },
                },
            },
            {
                body: {
                    query: "data engineer",
                    filters: {
                        crm_status_or: [
                            "open",
                        ],
                    },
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
                query: "data engineer",
            },
        },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: {
            body: {
                query: "data engineer",
                limit: 25,
                filters: {
                    job_country_code_or: [
                        "DE",
                    ],
                    remote: false,
                },
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one call with postings, whatever the limit`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                query: "data engineer",
                limit: 25,
            },
        }),
        {
            credits: {
                default: 20,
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
                    query: "data engineer in Berlin",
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
        assertEquals(
            "metadata" in (result.output as Record<string, unknown>),
            true,
        );
    },
});
