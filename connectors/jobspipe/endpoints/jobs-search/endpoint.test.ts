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

const ID = "jobspipe#jobs/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        job_title_or: [
            "data engineer",
        ],
        job_country_code_or: [
            "US",
        ],
        include_technologies: true,
        limit: 3,
    },
};

Deno.test(`${ID} happy (synthetic): the receipt settles: 2 new jobs and 2 technologies lines, one job already paid`, async () => {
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
            default: 4,
        },
        evidence: {
            RESULT: 4,
        },
    });
    // the receipt and the account fields are gone; the jobs are as sent
    assertEquals(result.output, {
        metadata: {
            total_results: null,
            next_cursor: "c2",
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
                technologies: [
                    {
                        slug: "postgresql",
                        name: "PostgreSQL",
                        tier: "confirmed",
                    },
                ],
            },
            {
                id: "jp-0002",
                job_title: "Data Engineer",
                url: "https://jobs.example.com/postings/2",
                date_posted: "2026-12-20",
                company: "Example Corp",
                company_domain: "example.com",
                location: "Austin, TX, United States",
                remote: false,
                status: "active",
            },
            {
                id: "jp-0003",
                job_title: "Senior Data Engineer",
                url: "https://jobs.example.com/postings/3",
                date_posted: "2026-12-20",
                company: "Example Corp",
                company_domain: "example.com",
                location: "Austin, TX, United States",
                remote: false,
                status: "active",
                technologies: [
                    {
                        slug: "postgresql",
                        name: "PostgreSQL",
                        tier: "confirmed",
                    },
                ],
            },
        ],
    });
});

Deno.test(`${ID} every job already paid this month: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            metadata: {
                next_cursor: null,
                credits_charged: 0,
                jobs_already_paid: 3,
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
                    technologies: [
                        {
                            slug: "postgresql",
                            name: "PostgreSQL",
                            tier: "confirmed",
                        },
                    ],
                },
                {
                    id: "jp-0002",
                    job_title: "Data Engineer",
                    url: "https://jobs.example.com/postings/2",
                    date_posted: "2026-12-20",
                    company: "Example Corp",
                    company_domain: "example.com",
                    location: "Austin, TX, United States",
                    remote: false,
                    status: "active",
                },
                {
                    id: "jp-0003",
                    job_title: "Senior Data Engineer",
                    url: "https://jobs.example.com/postings/3",
                    date_posted: "2026-12-20",
                    company: "Example Corp",
                    company_domain: "example.com",
                    location: "Austin, TX, United States",
                    remote: false,
                    status: "active",
                    technologies: [
                        {
                            slug: "postgresql",
                            name: "PostgreSQL",
                            tier: "confirmed",
                        },
                    ],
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
    assertEquals(result.output, {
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
                technologies: [
                    {
                        slug: "postgresql",
                        name: "PostgreSQL",
                        tier: "confirmed",
                    },
                ],
            },
            {
                id: "jp-0002",
                job_title: "Data Engineer",
                url: "https://jobs.example.com/postings/2",
                date_posted: "2026-12-20",
                company: "Example Corp",
                company_domain: "example.com",
                location: "Austin, TX, United States",
                remote: false,
                status: "active",
            },
            {
                id: "jp-0003",
                job_title: "Senior Data Engineer",
                url: "https://jobs.example.com/postings/3",
                date_posted: "2026-12-20",
                company: "Example Corp",
                company_domain: "example.com",
                location: "Austin, TX, United States",
                remote: false,
                status: "active",
                technologies: [
                    {
                        slug: "postgresql",
                        name: "PostgreSQL",
                        tier: "confirmed",
                    },
                ],
            },
        ],
    });
});

Deno.test(`${ID} no receipt: every row plus every row naming a technology (synthetic)`, async () => {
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
                    technologies: [
                        {
                            slug: "postgresql",
                            name: "PostgreSQL",
                            tier: "confirmed",
                        },
                    ],
                },
                {
                    id: "jp-0002",
                    job_title: "Data Engineer",
                    url: "https://jobs.example.com/postings/2",
                    date_posted: "2026-12-20",
                    company: "Example Corp",
                    company_domain: "example.com",
                    location: "Austin, TX, United States",
                    remote: false,
                    status: "active",
                },
                {
                    id: "jp-0003",
                    job_title: "Senior Data Engineer",
                    url: "https://jobs.example.com/postings/3",
                    date_posted: "2026-12-20",
                    company: "Example Corp",
                    company_domain: "example.com",
                    location: "Austin, TX, United States",
                    remote: false,
                    status: "active",
                    technologies: [
                        {
                            slug: "postgresql",
                            name: "PostgreSQL",
                            tier: "confirmed",
                        },
                    ],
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
            default: 5,
        },
        evidence: {
            RESULT: 5,
        },
    });
});

Deno.test(`${ID} a search that matches nothing is free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            metadata: {
                next_cursor: null,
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

Deno.test(`${ID} provider error (synthetic 400): relayed as sent, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 400,
        body: {
            error: "Invalid search filters: unknown filter job_titel_or",
            message: "Did you mean job_title_or?",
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
        error: "Invalid search filters: unknown filter job_titel_or",
        message: "Did you mean job_title_or?",
    });
});

Deno.test(`${ID}: the schema gate — strict body, the vendor's ranges`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    job_title_or: [
                        "data engineer",
                    ],
                    blur_company_data: true,
                },
            },
            {
                body: {
                    crm_status_or: [
                        "open",
                    ],
                },
            },
            {
                body: {
                    limit: 0,
                },
            },
            {
                body: {
                    posted_at_max_age_days: 366,
                },
            },
            {
                body: {
                    job_function_or: [
                        "Software",
                    ],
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
                job_title_or: [
                    "data engineer",
                ],
                limit: 500,
                posted_at_max_age_days: 365,
                job_function_or: [
                    "Engineering",
                ],
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: limit defaults to 25 jobs`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                job_title_or: [
                    "data engineer",
                ],
            },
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

Deno.test(`${ID} estimate: a limit above 100 holds 100, doubled with include_technologies`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                limit: 500,
                include_technologies: true,
            },
        }),
        {
            credits: {
                default: 200,
            },
            evidence: {
                RESULT: 200,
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
                    limit: 2,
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
