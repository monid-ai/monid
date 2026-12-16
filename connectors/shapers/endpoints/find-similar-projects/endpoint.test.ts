import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "shapers#find-similar-projects";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy: non-empty projects list bills $0.75`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                repo: "karpathy/llm.c",
                limit: 2,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.75 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} empty / not_covered: settles at zero`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-empty.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                repo: "unknown-org/unindexed-repo",
                limit: 5,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { RESULT: 0 },
    });
});

Deno.test(`${ID} provider error: 401 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { repo: "karpathy/llm.c" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "invalid or missing API key",
        raw: { error: "invalid or missing API key" },
    });
});

Deno.test(`${ID} estimate and schema gates`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, { body: { repo: "karpathy/llm.c" } }),
        { credits: { default: 0.75 }, evidence: { RESULT: 1 } },
    );

    await assertRejects(
        () => estimateEndpoint(unit, { body: { repo: "" } }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                body: { repo: "karpathy/llm.c", limit: 26 },
            }),
        Error,
        "INVALID_INPUT",
    );

    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    await assertInputAccepted({
        unit,
        input: { body: { repo: "karpathy/llm.c", limit: 2 } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on SHAPERS_API_KEY)`,
    ignore: liveSkip("shapers"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { repo: "karpathy/llm.c", limit: 3 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(Array.isArray(output.projects), true);
    },
});
