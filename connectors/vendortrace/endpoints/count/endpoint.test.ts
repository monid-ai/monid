import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("vendortrace#v1/discover/count happy (recorded): free preflight count settles 0 credits", async () => {
    const unit = await testSealedUnit("vendortrace#v1/discover/count");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { uses_ai: true } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: {},
    });
    const rawBody = fixture.calls[0].res.body as Record<string, unknown>;
    const {
        credits_used: _cu,
        usd_cost: _uc,
        balance_usd: _bu,
        ...expectedMeta
    } = rawBody.meta as Record<string, unknown>;
    assertEquals<unknown>(result.output, { ...rawBody, meta: expectedMeta });
    const outMeta = (result.output as Record<string, unknown>).meta as Record<
        string,
        unknown
    >;
    assertEquals("credits_used" in outMeta, false);
    assertEquals("usd_cost" in outMeta, false);
    assertEquals("balance_usd" in outMeta, false);
    assertEquals(
        typeof (result.output as Record<string, unknown>).total_matches,
        "number",
    );
});

Deno.test("vendortrace#v1/discover/count provider error (recorded 401): zero usage", async () => {
    const unit = await testSealedUnit("vendortrace#v1/discover/count");
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { uses_ai: true } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("vendortrace#v1/discover/count schema gate: rejects unknown key and out-of-range score, allows valid twin", async () => {
    const unit = await testSealedUnit("vendortrace#v1/discover/count");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const badInputs: Record<string, string | number | boolean>[] = [
        { uses_ai: true, vendro: "anthropic" },
        { min_b2b_saas_confidence: 101 },
    ];
    for (const queryParams of badInputs) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    const error = await assertRejects(() =>
        runEndpoint({
            unit,
            input: {
                queryParams: {
                    vendor: "anthropic",
                    min_b2b_saas_confidence: 60,
                },
            },
            mode: "replay",
            fixture,
        })
    );
    assertEquals(String(error).includes("INVALID_INPUT"), false, String(error));
});

Deno.test({
    name: "vendortrace#v1/discover/count live (gated on VENDORTRACE_API_KEY)",
    ignore: liveSkip("vendortrace"),
    fn: async () => {
        const unit = await testSealedUnit("vendortrace#v1/discover/count");
        const result = await runEndpoint({
            unit,
            input: { queryParams: { uses_ai: true } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(
            typeof (result.output as Record<string, unknown>).total_matches,
            "number",
        );
    },
});
