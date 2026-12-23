import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ID = "since#calendar";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const input = { queryParams: { kind: "model", within: "90d", limit: 2 } };

Deno.test("since: FREE provider compiles three docs with no meter", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("since#")
    ).sort();
    assertEquals(ids, [
        "since#calendar",
        "since#packages/{ecosystem}/{name}",
        "since#since/{model}",
    ]);
    assertEquals(
        bundle.endpoints[ID].request.url,
        "https://api.since.dev/v1/calendar",
    );
    // FREE (D27): no consolidate, and both quantities slots are the one
    // compiler-synthesized entry, shared across the provider's docs
    const doc = bundle.endpoints[ID];
    assertEquals(doc.usage.consolidate, undefined);
    const synthesizedKey = doc.usage.evidence.$fn.key;
    assertEquals(doc.usage.estimate.$fn.key, synthesizedKey);
    for (const id of ids) {
        assertEquals(
            bundle.endpoints[id].usage.evidence.$fn.key,
            synthesizedKey,
        );
    }
    assertEquals(
        bundle.fnTable[synthesizedKey].provenance,
        "core#usage.synthesizedEmpty",
    );
});

Deno.test(`${ID} happy (recorded 2026-12-06): FREE settle, body is the contract`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}calendar-ok.json`);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // no output projection: the recorded body IS the contract
    assertEquals(result.output, fixture.calls[0].res.body);
    const entries = (result.output as Record<string, unknown>)
        .entries as Record<string, unknown>[];
    assertEquals(entries.length, 2);
    assertEquals(entries[0].kind, "model");
    assert(typeof entries[0].date === "string");
});

Deno.test(`${ID} schema gate: rejects an unknown kind and a bad window`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}calendar-ok.json`);
    // an unknown kind, a window not in days, and a misspelled filter name
    const bad: Record<string, string>[] = [
        { kind: "language" },
        { within: "90 days" },
        { kinds: "model" },
    ];
    for (const queryParams of bad) {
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
});

Deno.test(`${ID} provider error (recorded 400): an invalid cursor is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { cursor: "bogus" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}calendar-bad-cursor.json`),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assert(
        String(output.message).startsWith("cursor: this cursor is not valid"),
    );
});

Deno.test({
    name: `${ID} live (gated on SINCE_API_KEY)`,
    ignore: liveSkip("since"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assert(
            Array.isArray((result.output as Record<string, unknown>).entries),
        );
    },
});
