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

const ID = "jobspipe#enrich/email";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        items: [
            {
                linkedin_url: "https://www.linkedin.com/in/jane-doe-example",
            },
            {
                full_name: "John Roe",
                domain: "example.com",
            },
        ],
    },
};

Deno.test(`${ID} happy (synthetic): one work email found, one revealed before: the 25-credit receipt settles`, async () => {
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
            default: 25,
        },
        evidence: {
            RESULT: 1,
        },
    });
    // credits dropped, the earlier reveal reads as enriched
    assertEquals(result.output, {
        results: [
            {
                index: 0,
                status: "enriched",
                email: "jane.doe@example.com",
                verified: true,
            },
            {
                index: 1,
                status: "enriched",
                email: "john.roe@example.com",
                verified: true,
            },
        ],
        found: 2,
    });
});

Deno.test(`${ID} items refused on the provider account: plain errors, not charged (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            results: [
                {
                    index: 0,
                    status: "insufficient_credits",
                    credits: 0,
                },
                {
                    index: 1,
                    status: "error",
                    message: "Lookups are paused for this workspace.",
                    credits: 0,
                },
            ],
            found: 0,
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
                status: "error",
            },
            {
                index: 1,
                status: "error",
            },
        ],
        found: 0,
    });
});

Deno.test(`${ID} no receipt: 25 credits per item reported enriched (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            results: [
                {
                    index: 0,
                    status: "enriched",
                    email: "jane.doe@example.com",
                    verified: true,
                    credits: 25,
                },
                {
                    index: 1,
                    status: "not_found",
                    credits: 0,
                },
            ],
            found: 1,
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
            default: 25,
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
            error: "items must hold 1 to 100 entries",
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
        error: "items must hold 1 to 100 entries",
    });
});

Deno.test(`${ID}: the schema gate — a LinkedIn URL, or a full name with a domain; no blank field`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    items: [],
                },
            },
            {
                body: {
                    items: [
                        {
                            linkedin_url: "",
                        },
                    ],
                },
            },
            {
                body: {
                    items: [
                        {
                            full_name: "",
                            domain: "example.com",
                        },
                    ],
                },
            },
            {
                body: {
                    items: [
                        {
                            full_name: "Jane Doe",
                        },
                    ],
                },
            },
            {
                body: {
                    items: [
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                        },
                    ],
                },
            },
            {
                body: {
                    items: [
                        {
                            linkedin_url:
                                "https://www.linkedin.com/in/jane-doe-example",
                            type: "personal",
                        },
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
                items: [
                    {
                        full_name: "Jane Doe",
                        domain: "example.com",
                        type: "work",
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: {
            body: {
                items: [
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: 25 credits per person sent`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                items: [
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    {
                        full_name: "John Roe",
                        domain: "example.com",
                    },
                ],
            },
        }),
        {
            credits: {
                default: 50,
            },
            evidence: {
                RESULT: 2,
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
                    items: [
                        {
                            full_name: "Jane Doe",
                            domain: "example.com",
                        },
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
