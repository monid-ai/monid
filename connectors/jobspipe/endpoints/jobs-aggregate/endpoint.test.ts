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

const ID = "jobspipe#jobs/aggregate";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        job_title_or: [
            "data engineer",
        ],
        group_by: [
            "country",
        ],
    },
};

Deno.test(`${ID} happy (synthetic): the 5-credit receipt settles`, async () => {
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
            default: 5,
        },
        evidence: {
            RESULT: 1,
        },
    });
    assertEquals(result.output, {
        metadata: {
            total_jobs: 30,
            returned_groups: 2,
            truncated: false,
            group_by: [
                "country",
            ],
            order: "jobs_desc",
        },
        data: [
            {
                key: {
                    country: "US",
                },
                jobs: 20,
                companies: 12,
            },
            {
                key: {
                    country: "GB",
                },
                jobs: 10,
                companies: 7,
            },
        ],
    });
});

Deno.test(`${ID} no receipt: 5 credits when a group came back, free when none did (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const { data, usage } of [
            {
                data: [
                    {
                        key: {
                            country: "US",
                        },
                        jobs: 20,
                        companies: 12,
                    },
                    {
                        key: {
                            country: "GB",
                        },
                        jobs: 10,
                        companies: 7,
                    },
                ],
                usage: { credits: { default: 5 }, evidence: { RESULT: 1 } },
            },
            {
                data: [],
                usage: { credits: {}, evidence: { RESULT: 0 } },
            },
        ]
    ) {
        fixture.calls[0].res = {
            status: 200,
            body: { metadata: { truncated: false }, data },
        };
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, usage);
    }
});

Deno.test(`${ID} provider error (synthetic 400): relayed as sent, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 400,
        body: {
            error: "interval is only accepted when group_by includes posted",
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
        error: "interval is only accepted when group_by includes posted",
    });
});

Deno.test(`${ID}: the schema gate — 1 or 2 known dimensions`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    group_by: [],
                },
            },
            {
                body: {
                    group_by: [
                        "country",
                        "city",
                        "skill",
                    ],
                },
            },
            {
                body: {
                    group_by: [
                        "company",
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
                group_by: [
                    "posted",
                    "country",
                ],
                interval: "week",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one call, whatever the groups`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                group_by: [
                    "skill",
                ],
                limit: 200,
            },
        }),
        {
            credits: {
                default: 5,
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
                    job_title_or: [
                        "data engineer",
                    ],
                    group_by: [
                        "country",
                    ],
                    limit: 3,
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
