import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { sentBody } from "../../test-support.ts";

const ID = "jobspipe#apply/queue";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        profile: {
            name: "Jane Doe",
        },
        search: {
            titles: [
                "Data Engineer",
            ],
            limit: 1,
        },
    },
};

Deno.test(`${ID} happy (synthetic): one queued job: the X-Credits-Charged receipt settles`, async () => {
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
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} a header receipt of 0: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        headers: {
            "x-credits-charged": "0",
        },
        body: {
            jobs: [
                {
                    id: "jp-0001",
                    title: "Data Engineer",
                    company: "Example Corp",
                    url: "https://jobs.example.com/postings/1",
                    fit_score: 0.92,
                    ready: true,
                    left: [],
                },
            ],
            counts: {
                found: 3,
                excluded: 1,
                closed: 1,
                unsupported: 0,
                unchecked: 0,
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

Deno.test(`${ID} no header: 1 credit per queued job (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            jobs: [
                {
                    id: "jp-0001",
                    title: "Data Engineer",
                    company: "Example Corp",
                    url: "https://jobs.example.com/postings/1",
                    fit_score: 0.92,
                    ready: true,
                    left: [],
                },
            ],
            counts: {
                found: 3,
                excluded: 1,
                closed: 1,
                unsupported: 0,
                unchecked: 0,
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
            error: "the filters must select postings",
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
        error: "the filters must select postings",
    });
});

Deno.test(`${ID}: the schema gate — exactly one of search or filters`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    profile: {},
                },
            },
            {
                body: {
                    profile: {},
                    search: {
                        titles: [
                            "Data Engineer",
                        ],
                    },
                    filters: {
                        remote: true,
                    },
                },
            },
            {
                body: {
                    profile: {},
                    search: {
                        titles: [],
                    },
                },
            },
            {
                body: {
                    profile: {},
                    filters: {
                        remote: true,
                    },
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
            body: {
                profile: {},
                search: {
                    titles: [
                        "Data Engineer",
                    ],
                },
            },
        },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: {
            body: {
                profile: {},
                filters: {
                    job_title_or: [
                        "data engineer",
                    ],
                },
                limit: 100,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID}: the schema gate — filters take search's job_id_or, job_ids and semantic_query; a refused key is reported on filters`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const filters of <Record<string, Json>[]> [
            { job_id_or: ["4412093"] },
            { job_ids: ["4412093"] },
            { semantic_query: "people who build payment systems" },
        ]
    ) {
        await assertInputAccepted({
            unit,
            input: { body: { profile: {}, filters } },
            mode: "replay",
            fixture,
        });
    }
    for (
        const refused of <Record<string, Json>[]> [
            { max_per_company: 3 },
            { delta_cursor: "abc" },
            { crm_status_or: ["customer"] },
            { crm_status_not: ["customer"] },
            { limit: 10 },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: {
                        body: {
                            profile: {},
                            filters: {
                                job_title_or: ["data engineer"],
                                ...refused,
                            },
                        },
                    },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "/filters must NOT have additional properties",
            JSON.stringify(refused),
        );
    }
});

Deno.test(`${ID} estimate: a search queue defaults to 25 jobs`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                profile: {},
                search: {
                    titles: [
                        "Data Engineer",
                    ],
                },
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

Deno.test(`${ID} estimate: a filters queue holds its limit`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                profile: {},
                filters: {
                    remote: true,
                },
                limit: 40,
            },
        }),
        {
            credits: {
                default: 40,
            },
            evidence: {
                RESULT: 40,
            },
        },
    );
});

Deno.test(`${ID} wire: a search without a limit is sent with search.limit 25`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    assertEquals(
        await sentBody(ID, {
            body: {
                profile: {},
                search: {
                    titles: [
                        "Data Engineer",
                    ],
                    remote: true,
                },
            },
        }, fixture.calls[0].res.body),
        {
            profile: {},
            search: {
                titles: [
                    "Data Engineer",
                ],
                remote: true,
                limit: 25,
            },
        },
    );
});

Deno.test(`${ID} wire: filters without a limit are sent with limit 25`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    assertEquals(
        await sentBody(ID, {
            body: {
                profile: {},
                filters: {
                    remote: true,
                },
            },
        }, fixture.calls[0].res.body),
        {
            profile: {},
            filters: {
                remote: true,
            },
            limit: 25,
        },
    );
});

Deno.test(`${ID} wire: the caller's search.limit is sent as given`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    assertEquals(
        await sentBody(ID, {
            body: {
                profile: {},
                search: {
                    titles: [
                        "Data Engineer",
                    ],
                    limit: 7,
                },
            },
        }, fixture.calls[0].res.body),
        {
            profile: {},
            search: {
                titles: [
                    "Data Engineer",
                ],
                limit: 7,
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
            "jobs" in (result.output as Record<string, unknown>),
            true,
        );
    },
});
