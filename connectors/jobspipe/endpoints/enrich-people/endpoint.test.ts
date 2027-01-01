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

const ID = "jobspipe#enrich/people";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        q: "data engineers in Austin",
        limit: 2,
    },
};

Deno.test(`${ID} happy (synthetic): two people: the 90-credit receipt settles`, async () => {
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
            default: 90,
        },
        evidence: {
            RESULT: 2,
        },
    });
    assertEquals(result.output, {
        people: [
            {
                full_name: "Jane Doe",
                title: "Data Engineer",
                company: "Example Corp",
                linkedin_url: "https://www.linkedin.com/in/jane-doe-example",
            },
            {
                full_name: "John Roe",
                title: "Data Engineer",
                company: "Example Corp",
                linkedin_url: null,
            },
        ],
    });
});

Deno.test(`${ID} the same search again while fresh: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            people: [
                {
                    full_name: "Jane Doe",
                    title: "Data Engineer",
                    company: "Example Corp",
                    linkedin_url:
                        "https://www.linkedin.com/in/jane-doe-example",
                },
                {
                    full_name: "John Roe",
                    title: "Data Engineer",
                    company: "Example Corp",
                    linkedin_url: null,
                },
            ],
            cached: true,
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
        people: [
            {
                full_name: "Jane Doe",
                title: "Data Engineer",
                company: "Example Corp",
                linkedin_url: "https://www.linkedin.com/in/jane-doe-example",
            },
            {
                full_name: "John Roe",
                title: "Data Engineer",
                company: "Example Corp",
                linkedin_url: null,
            },
        ],
    });
});

Deno.test(`${ID} no receipt: 45 credits per person (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            people: [
                {
                    full_name: "Jane Doe",
                    title: "Data Engineer",
                    company: "Example Corp",
                    linkedin_url:
                        "https://www.linkedin.com/in/jane-doe-example",
                },
                {
                    full_name: "John Roe",
                    title: "Data Engineer",
                    company: "Example Corp",
                    linkedin_url: null,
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
            default: 90,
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
            error: "send q or title",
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
        error: "send q or title",
    });
});

Deno.test(`${ID}: the schema gate — q, title or both; limit 1 to 25`, async () => {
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
                    q: "data engineers",
                    limit: 26,
                },
            },
            {
                body: {
                    title: [
                        "a",
                        "b",
                        "c",
                        "d",
                        "e",
                        "f",
                        "g",
                        "h",
                        "i",
                        "j",
                        "k",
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
                title: "Data Engineer",
            },
        },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: {
            body: {
                q: "data engineers",
                title: [
                    "a",
                    "b",
                ],
                country: "US",
                limit: 25,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: limit defaults to 10 people`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                q: "data engineers",
            },
        }),
        {
            credits: {
                default: 450,
            },
            evidence: {
                RESULT: 10,
            },
        },
    );
});

Deno.test(`${ID} estimate: the caller's limit`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                title: "cto",
                limit: 25,
            },
        }),
        {
            credits: {
                default: 1125,
            },
            evidence: {
                RESULT: 25,
            },
        },
    );
});

Deno.test(`${ID} wire: a missing limit is sent as 10`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    assertEquals(
        await sentBody(ID, {
            body: {
                q: "data engineers",
            },
        }, fixture.calls[0].res.body),
        {
            q: "data engineers",
            limit: 10,
        },
    );
});

Deno.test(`${ID} wire: the caller's limit is sent as given`, async () => {
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    assertEquals(
        await sentBody(ID, {
            body: {
                title: "cto",
                limit: 3,
            },
        }, fixture.calls[0].res.body),
        {
            title: "cto",
            limit: 3,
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
                    q: "data engineer",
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
            "people" in (result.output as Record<string, unknown>),
            true,
        );
    },
});
