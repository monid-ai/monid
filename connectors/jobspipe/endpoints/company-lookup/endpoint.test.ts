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

const ID = "jobspipe#companies/{key}";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    pathParams: {
        key: "example.com",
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
        key: "1234567890123456789",
        name: "Example Corp",
        domain: "example.com",
        url: "https://example.com",
        employee_count: 120,
        linkedin_url: "https://www.linkedin.com/company/example-corp",
        description: "Example Corp makes example software.",
        founded: "2010",
        metadata: {},
    });
});

Deno.test(`${ID} no receipt: 3 credits (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            key: "1234567890123456789",
            name: "Example Corp",
            domain: "example.com",
            url: "https://example.com",
            employee_count: 120,
            linkedin_url: "https://www.linkedin.com/company/example-corp",
            description: "Example Corp makes example software.",
            founded: "2010",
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
            error: "company not found",
            candidates: [
                {
                    name: "Example Corporation",
                    domain: "example.org",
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
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "company not found",
        candidates: [
            {
                name: "Example Corporation",
                domain: "example.org",
            },
        ],
    });
});

Deno.test(`${ID}: the schema gate — 1 to 253 characters`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                pathParams: {
                    key: "",
                },
            },
            {
                pathParams: {
                    key: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
                },
            },
            {
                pathParams: {
                    key: ".",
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
                key: "Example Corp",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one company`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: {
                key: "example.com",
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
        // example.com may resolve to no company: then a 404 at zero usage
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
