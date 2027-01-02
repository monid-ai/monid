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

const ID = "jobspipe#enrich/verify";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        emails: [
            "jane.doe@example.com",
            "info@example.com",
        ],
    },
};

Deno.test(`${ID} happy (synthetic): two verdicts, catch_all charged like the others: 6 credits`, async () => {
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
            default: 6,
        },
        evidence: {
            RESULT: 2,
        },
    });
    assertEquals(result.output, {
        results: [
            {
                index: 0,
                email: "jane.doe@example.com",
                status: "valid",
            },
            {
                index: 1,
                email: "info@example.com",
                status: "catch_all",
            },
        ],
        checked: 2,
        verdicts: 2,
    });
});

Deno.test(`${ID} verdicts the account already holds: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            results: [
                {
                    index: 0,
                    email: "jane.doe@example.com",
                    status: "valid",
                    credits: 0,
                    cached: true,
                },
            ],
            checked: 1,
            verdicts: 1,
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
        results: [
            {
                index: 0,
                email: "jane.doe@example.com",
                status: "valid",
            },
        ],
        checked: 1,
        verdicts: 1,
    });
});

Deno.test(`${ID} past max_credits: insufficient_credits stays, it is the caller's own cap (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            results: [
                {
                    index: 0,
                    email: "jane.doe@example.com",
                    status: "valid",
                    credits: 3,
                    cached: false,
                },
                {
                    index: 1,
                    email: "info@example.com",
                    status: "insufficient_credits",
                    credits: 0,
                    cached: false,
                },
            ],
            checked: 1,
            verdicts: 1,
            credits_charged: 3,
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
    assertEquals(result.output, {
        results: [
            {
                index: 0,
                email: "jane.doe@example.com",
                status: "valid",
            },
            {
                index: 1,
                email: "info@example.com",
                status: "insufficient_credits",
            },
        ],
        checked: 1,
        verdicts: 1,
    });
});

Deno.test(`${ID} no receipt: the credits each item reports (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            results: [
                {
                    index: 0,
                    email: "jane.doe@example.com",
                    status: "valid",
                    credits: 3,
                    cached: false,
                },
                {
                    index: 1,
                    email: "info@example.com",
                    status: "catch_all",
                    credits: 3,
                    cached: false,
                },
            ],
            checked: 2,
            verdicts: 2,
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
            error: "emails must hold at least one address",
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
        error: "emails must hold at least one address",
    });
});

Deno.test(`${ID}: the schema gate — 1 to 25 addresses of 1 to 254 characters`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    emails: [],
                },
            },
            {
                body: {
                    emails: [
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                        "a@example.com",
                    ],
                },
            },
            {
                body: {
                    emails: [
                        "",
                    ],
                },
            },
            {
                body: {
                    emails: [
                        "a@example.com",
                    ],
                    max_credits: -1,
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
                emails: [
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                    "a@example.com",
                ],
                max_credits: 0,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: 3 credits per address`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                emails: [
                    "a@example.com",
                    "b@example.com",
                ],
            },
        }),
        {
            credits: {
                default: 6,
            },
            evidence: {
                RESULT: 2,
            },
        },
    );
});

Deno.test(`${ID} estimate: at most the verdicts max_credits pays for`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                emails: [
                    "a@example.com",
                    "b@example.com",
                ],
                max_credits: 4,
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
                    emails: [
                        "jane.doe@example.com",
                    ],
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
            "results" in (result.output as Record<string, unknown>),
            true,
        );
    },
});
