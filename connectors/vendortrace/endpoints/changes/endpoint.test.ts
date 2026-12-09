import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("vendortrace#v1/changes happy (recorded): returns GTM changes and settles 2 credits", async () => {
    const unit = await testSealedUnit("vendortrace#v1/changes");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: { change_type: "ad_channel_launched", limit: 2 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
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
    assertEquals(output.total_changes, 2);
    assertEquals((output.changes as unknown[]).length, 2);
});

Deno.test("vendortrace#v1/changes empty (recorded): domain with no history settles 0 credits", async () => {
    const unit = await testSealedUnit("vendortrace#v1/changes");
    const fixture = await loadFixture(`${fixturesDir}empty.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                domain: "nonexistent-vendortrace-miss-99999.com",
                limit: 2,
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
        ((result.output as Record<string, unknown>).changes as unknown[])
            .length,
        0,
    );
});

Deno.test("vendortrace#v1/changes provider error (recorded 401): zero usage", async () => {
    const unit = await testSealedUnit("vendortrace#v1/changes");
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: { change_type: "ad_channel_launched", limit: 2 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("vendortrace#v1/changes schema gate: rejects invalid change_type and unknown key, allows valid twin", async () => {
    const unit = await testSealedUnit("vendortrace#v1/changes");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const badInputs: Record<string, string | number | boolean>[] = [
        { change_type: "not_a_trigger" },
        { domain: "vanta.com", vendro: "cursor" },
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
                queryParams: { change_type: "trust_center_launched", limit: 5 },
            },
            mode: "replay",
            fixture,
        })
    );
    assertEquals(String(error).includes("INVALID_INPUT"), false, String(error));
});

Deno.test({
    name: "vendortrace#v1/changes live (gated on VENDORTRACE_API_KEY)",
    ignore: liveSkip("vendortrace"),
    fn: async () => {
        const unit = await testSealedUnit("vendortrace#v1/changes");
        const result = await runEndpoint({
            unit,
            input: {
                queryParams: { change_type: "ad_channel_launched", limit: 2 },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(
            Array.isArray((result.output as Record<string, unknown>).changes),
            true,
        );
    },
});
