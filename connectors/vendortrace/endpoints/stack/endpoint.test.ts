import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("vendortrace#v1/stack happy (recorded): resolves domain and settles 1 credit", async () => {
    const unit = await testSealedUnit("vendortrace#v1/stack");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "vanta.com" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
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
    const output = result.output as Record<string, unknown>;
    assertEquals(output.domain, "vanta.com");
    assertEquals(output.resolved, true);
    assertEquals(Array.isArray(output.vendors), true);
});

Deno.test("vendortrace#v1/stack empty/miss (recorded): unresolved domain settles 0 credits", async () => {
    const unit = await testSealedUnit("vendortrace#v1/stack");
    const fixture = await loadFixture(`${fixturesDir}empty.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: { domain: "nonexistent-vendortrace-miss-99999.com" },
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
    assertEquals((result.output as Record<string, unknown>).resolved, false);
});

Deno.test("vendortrace#v1/stack provider error (recorded 401): zero usage", async () => {
    const unit = await testSealedUnit("vendortrace#v1/stack");
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "vanta.com" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("vendortrace#v1/stack schema gate: rejects unknown query key, allows valid twin", async () => {
    const unit = await testSealedUnit("vendortrace#v1/stack");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    queryParams: { domain: "vanta.com", unknown_flag: true },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    const error = await assertRejects(() =>
        runEndpoint({
            unit,
            input: { queryParams: { domain: "resend.com", refresh: false } },
            mode: "replay",
            fixture,
        })
    );
    assertEquals(String(error).includes("INVALID_INPUT"), false, String(error));
});

Deno.test({
    name: "vendortrace#v1/stack live (gated on VENDORTRACE_API_KEY)",
    ignore: liveSkip("vendortrace"),
    fn: async () => {
        const unit = await testSealedUnit("vendortrace#v1/stack");
        const result = await runEndpoint({
            unit,
            input: { queryParams: { domain: "vanta.com" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(output.domain, "vanta.com");
        assertEquals(typeof output.resolved, "boolean");
    },
});
