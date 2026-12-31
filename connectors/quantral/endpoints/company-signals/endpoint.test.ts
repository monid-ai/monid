import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("quantral: usage fn provenance, one auth fn and synthesized usage on every endpoint", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("quantral#")
    ).sort();
    assertEquals(ids, [
        "quantral#companies/profile",
        "quantral#companies/score",
        "quantral#companies/search",
        "quantral#companies/signals",
        "quantral#signals/top",
        "quantral#stories",
    ]);
    // Neither the provider nor any endpoint declares estimate or evidence
    // fns: flat PER_CALL and FREE models both take the compiler-synthesized
    // empty fn, one shared key across all six.
    const synthesizedKey =
        bundle.endpoints["quantral#companies/search"].usage.estimate.$fn.key;
    assertEquals(
        bundle.fnTable[synthesizedKey].provenance,
        "core#usage.synthesizedEmpty",
    );
    const authKey = bundle.endpoints[ids[0]].auth.inject.$fn.key;
    assertEquals(bundle.fnTable[authKey].provenance, "presets#auth.bearer");
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.usage.estimate.$fn.key, synthesizedKey, id);
        assertEquals(doc.usage.evidence.$fn.key, synthesizedKey, id);
        // no vendor meter in Quantral responses, so nothing consolidates
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.auth.inject.$fn.key, authKey, id);
    }
});

Deno.test("quantral#companies/signals happy (synthetic): flat $0.01 per call", async () => {
    const unit = await testSealedUnit("quantral#companies/signals");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { ticker: "NVDA" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    // whole-output equality: the body passes through untouched, no
    // billing fields added or left behind
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("quantral#companies/signals: schema gate, month 2026-13 rejected, 2026-12 accepted", async () => {
    const unit = await testSealedUnit("quantral#companies/signals");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    pathParams: { ticker: "NVDA" },
                    queryParams: { month: "2026-13" },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // the near-twin clears validation: the pure estimate runs on it
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: { ticker: "NVDA" },
            queryParams: { month: "2026-12" },
        }),
        {
            credits: { default: 0.01 },
            evidence: { CALL: 1 },
        },
    );
});

Deno.test("quantral#companies/signals provider error (synthetic 401): zero usage", async () => {
    const unit = await testSealedUnit("quantral#companies/signals");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { pathParams: { ticker: "NVDA" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "quantral#companies/signals live (gated on QUANTRAL_API_KEY)",
    ignore: liveSkip("quantral"),
    fn: async () => {
        const unit = await testSealedUnit("quantral#companies/signals");
        const result = await runEndpoint({
            unit,
            input: { pathParams: { ticker: "NVDA" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(output.ticker, "NVDA");
        assert(Array.isArray(output.signals));
    },
});
