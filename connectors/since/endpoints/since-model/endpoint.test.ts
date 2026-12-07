import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "since#since/{model}";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded 2026-12-06): FREE settle, cutoff and counts`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}since-model-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { model: "claude-sonnet-5-5" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const model = (result.output as Record<string, unknown>).model as Record<
        string,
        unknown
    >;
    assertEquals(model.id, "claude-sonnet-5-5");
    assert(typeof model.cutoff === "string");
});

Deno.test(`${ID} not listed (recorded 404): provider error, zero usage, message kept`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { model: "not-a-real-model-xyz" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}not-listed.json`),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assert(
        String(output.message).startsWith(
            "The knowledge cutoff of this model is not known",
        ),
    );
});

Deno.test(`${ID} schema gate: rejects an empty model`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}since-model-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { model: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // near-twin: a one-character id passes the same gate (the estimate is
    // pure, so no fixture is needed), and the 200-character ceiling holds
    assertEquals(await estimateEndpoint(unit, { pathParams: { model: "a" } }), {
        credits: {},
        evidence: {},
    });
    await assertRejects(
        () =>
            estimateEndpoint(unit, { pathParams: { model: "a".repeat(201) } }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on SINCE_API_KEY)`,
    ignore: liveSkip("since"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { pathParams: { model: "claude-sonnet-5-5" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        // shape, not amounts: the counts grow every day
        const model = (result.output as Record<string, unknown>)
            .model as Record<string, unknown>;
        assertEquals(model.id, "claude-sonnet-5-5");
        assert(typeof model.cutoff === "string", "cutoff is a date");
    },
});
