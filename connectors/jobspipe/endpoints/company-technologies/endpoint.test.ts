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

const ID = "jobspipe#companies/{key}/technologies";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    pathParams: {
        key: "example.com",
    },
    queryParams: {
        limit: 2,
    },
};

Deno.test(`${ID} happy (synthetic): the 3-credit receipt settles`, async () => {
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
        key: "example.com",
        num_technologies: 2,
        postings_read: 40,
        data: [
            {
                slug: "postgresql",
                name: "PostgreSQL",
                tier: "confirmed",
                postings: 12,
            },
            {
                slug: "kubernetes",
                name: "Kubernetes",
                tier: "likely",
                postings: 4,
            },
        ],
        metadata: {},
    });
});

Deno.test(`${ID} no receipt: 3 credits (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            key: "example.com",
            num_technologies: 2,
            postings_read: 40,
            data: [
                {
                    slug: "postgresql",
                    name: "PostgreSQL",
                    tier: "confirmed",
                    postings: 12,
                },
                {
                    slug: "kubernetes",
                    name: "Kubernetes",
                    tier: "likely",
                    postings: 4,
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
    });
});

Deno.test(`${ID}: the schema gate — the vendor's tiers, limit 1 to 1,000`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                pathParams: {
                    key: "example.com",
                },
                queryParams: {
                    tier_min: "strong",
                },
            },
            {
                pathParams: {
                    key: "example.com",
                },
                queryParams: {
                    limit: 1001,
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
                key: "example.com",
            },
            queryParams: {
                tier_min: "mentioned",
                limit: 1000,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one call`, async () => {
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
