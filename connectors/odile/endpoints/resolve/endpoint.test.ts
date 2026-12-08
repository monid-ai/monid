import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("odile: provider baseUrl lands in both compiled urls; FREE synthesizes empty usage", async () => {
    const bundle = await testBundle();
    assertEquals(
        bundle.endpoints["odile#resolve"].request.url,
        "https://api.odilelabs.com/a2a/v1/resolve",
    );
    assertEquals(
        bundle.endpoints["odile#business-card"].request.url,
        "https://api.odilelabs.com/a2a/v1/b/{biz}/agent-card.json",
    );
    const resolve = bundle.endpoints["odile#resolve"];
    const card = bundle.endpoints["odile#business-card"];
    assertEquals(resolve.usage.consolidate, undefined);
    assertEquals(card.usage.consolidate, undefined);
    const synthesizedKey = resolve.usage.evidence.$fn.key;
    assertEquals(resolve.usage.estimate.$fn.key, synthesizedKey);
    assertEquals(card.usage.evidence.$fn.key, synthesizedKey);
    assertEquals(
        bundle.fnTable[synthesizedKey].provenance,
        "core#usage.synthesizedEmpty",
    );
});

Deno.test("odile#resolve happy (captured 2026-12-08): listed number, FREE settle", async () => {
    const unit = await testSealedUnit("odile#resolve");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { number: "+15613752995" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // no output projection: the captured body IS the contract
    assertEquals(result.output, fixture.calls[0].res.body);
    const output = result.output as Record<string, unknown>;
    assertEquals(
        output.agent_card,
        "https://api.odilelabs.com/a2a/v1/b/odile-labs/agent-card.json",
    );
});

Deno.test("odile#resolve not listed (captured 2026-12-08): 404 is data, zero usage", async () => {
    const unit = await testSealedUnit("odile#resolve");
    const fixture = await loadFixture(`${fixturesDir}not-listed.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { number: "+12025550143" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("odile#resolve: a malformed number is rejected by the compiled schema; its near-twin passes", async () => {
    const unit = await testSealedUnit("odile#resolve");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    for (
        const number of [
            "+1561375299x",
            "15613752995",
            "+05613752995",
            "+1 5613752995",
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: { number } },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    const ok = await runEndpoint({
        unit,
        input: { queryParams: { number: "+15613752995" } },
        mode: "replay",
        fixture,
    });
    assertEquals(ok.httpStatus, 200);
});

Deno.test({
    name: "odile#resolve live (gated on ODILE credentials)",
    ignore: liveSkip("odile"),
    fn: async () => {
        const unit = await testSealedUnit("odile#resolve");
        const result = await runEndpoint({
            unit,
            input: { queryParams: { number: "+15613752995" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assert(
            typeof (result.output as Record<string, unknown>).agent_card ===
                "string",
            "agent_card URL present",
        );
    },
});
